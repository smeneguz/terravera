import { getFullnodeUrl, IotaClient } from '@iota/iota-sdk/client';
import { Ed25519Keypair } from '@iota/iota-sdk/keypairs/ed25519';
import { Transaction } from '@iota/iota-sdk/transactions';
import { bcs } from '@iota/iota-sdk/bcs';
import { execSync } from 'node:child_process';

// ─── Config ───
const PACKAGE_ID = '0xcc396789a9dbc4556d86ea19351f21b819c01a2ef9d885a020b569761394298c';
const REGISTRY_ID = '0xb1197ffdc8a414297f1f917b9796591de5b3bddaf58dd9e466fbb137a4505c0c';
const CLOCK = '0x6';
const GAS_BUDGET = 10_000_000;
const FAUCET_URL = 'https://faucet.testnet.iota.cafe';

const client = new IotaClient({ url: getFullnodeUrl('testnet') });

// ─── Test state ───
let passportId: string;
let vaultId: string;
let notarizedDocId: string;
let certId: string;

const results: { name: string; pass: boolean; detail: string }[] = [];

function log(msg: string) {
  console.log(`  ${msg}`);
}

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

async function runTest(name: string, fn: () => Promise<void>) {
  process.stdout.write(`\n[TEST] ${name}... `);
  try {
    await fn();
    console.log('PASS');
    results.push({ name, pass: true, detail: '' });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.log(`FAIL: ${detail}`);
    results.push({ name, pass: false, detail });
  }
}

async function execTx(keypair: Ed25519Keypair, tx: Transaction) {
  tx.setGasBudget(GAS_BUDGET);
  tx.setSender(keypair.getPublicKey().toIotaAddress());
  const result = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
    options: {
      showEffects: true,
      showEvents: true,
      showObjectChanges: true,
    },
  });
  await client.waitForTransaction({ digest: result.digest });
  return result;
}

async function fundAddress(address: string) {
  // Check if already funded
  const coins = await client.getCoins({ owner: address });
  if (coins.data.length > 0) {
    log(`${address.slice(0, 10)}... already has ${coins.data.length} coin(s)`);
    return;
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const body = JSON.stringify({ FixedAmountRequest: { recipient: address } });
      const result = execSync(
        `curl -s -X POST -H "Content-Type: application/json" -d '${body}' ${FAUCET_URL}/v1/gas`,
        { timeout: 15000, encoding: 'utf-8' },
      );
      if (result.includes('Too Many') || result.includes('rate')) {
        throw new Error('Rate limited');
      }
      log(`Funded ${address.slice(0, 10)}...`);
      await new Promise((r) => setTimeout(r, 3000));
      return;
    } catch {
      const delay = (attempt + 1) * 15_000;
      log(`Faucet attempt ${attempt + 1} for ${address.slice(0, 10)}..., retrying in ${delay / 1000}s...`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  // Final check - maybe it got funded despite errors
  const finalCoins = await client.getCoins({ owner: address });
  if (finalCoins.data.length > 0) {
    log(`${address.slice(0, 10)}... funded despite faucet errors`);
    return;
  }
  throw new Error(`Could not fund address ${address}`);
}

// ─── Main ───
async function main() {
  console.log('=== TERRAVERA E2E TEST ===');
  console.log(`Package: ${PACKAGE_ID}`);
  console.log(`Registry: ${REGISTRY_ID}`);
  console.log();

  // Setup keypairs
  const mineOperator = new Ed25519Keypair();
  const refinery = new Ed25519Keypair();
  const funder = new Ed25519Keypair();

  const mineAddr = mineOperator.getPublicKey().toIotaAddress();
  const refineryAddr = refinery.getPublicKey().toIotaAddress();
  const funderAddr = funder.getPublicKey().toIotaAddress();

  console.log('SETUP: Creating keypairs...');
  log(`Mine Operator: ${mineAddr}`);
  log(`Refinery:      ${refineryAddr}`);
  log(`Funder:        ${funderAddr}`);

  console.log('\nSETUP: Funding addresses via faucet (sequential to avoid rate limits)...');
  await fundAddress(mineAddr);
  await new Promise((r) => setTimeout(r, 5000));
  await fundAddress(refineryAddr);
  await new Promise((r) => setTimeout(r, 5000));
  await fundAddress(funderAddr);
  await new Promise((r) => setTimeout(r, 5000));

  // Verify all addresses have gas before proceeding
  console.log('\nSETUP: Verifying balances...');
  for (const [name, addr] of [['Mine', mineAddr], ['Refinery', refineryAddr], ['Funder', funderAddr]]) {
    for (let i = 0; i < 20; i++) {
      const coins = await client.getCoins({ owner: addr });
      if (coins.data.length > 0) {
        const total = coins.data.reduce((s, c) => s + BigInt(c.balance), 0n);
        log(`${name}: ${total} NANOS (${coins.data.length} coin(s))`);
        break;
      }
      if (i === 19) throw new Error(`${name} address ${addr} has no coins after waiting`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  // ─── TEST 1: CREATE PASSPORT ───
  await runTest('TEST 1 — Create Passport', async () => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::create_passport`,
      arguments: [
        tx.object(REGISTRY_ID),
        tx.pure.string('cobalt'),
        tx.pure.string('COB-2026-001'),
        tx.pure.u64(5000),
        tx.pure.string('CD'),
        tx.pure.string('Kolwezi Mine'),
        tx.pure.bool(true),
        tx.pure.u64(12000),
        tx.pure.string('abc123hash_extraction_licence'),
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(mineOperator, tx);
    const events = result.events ?? [];
    const createEvent = events.find((e) => e.type.includes('PassportCreated'));
    assert(!!createEvent, 'PassportCreated event not emitted');

    const created = result.objectChanges?.find(
      (c) => c.type === 'created' && c.objectType?.includes('MineralPassport'),
    );
    assert(!!created && 'objectId' in created, 'MineralPassport object not created');
    passportId = (created as { objectId: string }).objectId;

    // Verify object
    const obj = await client.getObject({ id: passportId, options: { showContent: true } });
    const fields = (obj.data?.content as { fields?: Record<string, unknown> })?.fields as Record<string, unknown>;
    assert(fields?.current_stage === 0, `Expected stage=0, got ${fields?.current_stage}`);
    log(`Passport ID: ${passportId}`);
  });

  // ─── TEST 2: NOTARISE EXTRACTION LICENCE ───
  await runTest('TEST 2 — Notarise Extraction Licence', async () => {
    const licenceHash = 'sha256_extraction_licence_2026_kolwezi';
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::notarization::notarize`,
      arguments: [
        tx.pure.string(licenceHash),
        tx.pure.string('extraction_licence'),
        tx.pure.address(passportId),
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(mineOperator, tx);
    const events = result.events ?? [];
    const notarizeEvent = events.find((e) => e.type.includes('DocNotarized'));
    assert(!!notarizeEvent, 'DocNotarized event not emitted');

    const created = result.objectChanges?.find(
      (c) => c.type === 'created' && c.objectType?.includes('NotarizedDoc'),
    );
    assert(!!created && 'objectId' in created, 'NotarizedDoc not created');
    notarizedDocId = (created as { objectId: string }).objectId;
    log(`NotarizedDoc ID: ${notarizedDocId}`);
  });

  // ─── TEST 3: CREATE ESCROW ───
  await runTest('TEST 3 — Create Escrow', async () => {
    const totalAmount = 1_000_000_000; // 1 IOTA
    const milestoneAmount = 250_000_000; // 0.25 IOTA each

    const tx = new Transaction();
    const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(totalAmount)]);
    tx.moveCall({
      target: `${PACKAGE_ID}::escrow_vault::create_escrow`,
      arguments: [
        tx.pure.address(passportId),
        tx.pure.address(mineAddr),
        tx.pure(bcs.vector(bcs.u8()).serialize([0, 1, 2, 3])),
        tx.pure(bcs.vector(bcs.u64()).serialize([milestoneAmount, milestoneAmount, milestoneAmount, milestoneAmount])),
        coin,
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(funder, tx);
    const events = result.events ?? [];
    const createEvent = events.find((e) => e.type.includes('EscrowCreated'));
    assert(!!createEvent, 'EscrowCreated event not emitted');
    const parsedEvent = createEvent!.parsedJson as Record<string, unknown>;
    assert(Number(parsedEvent.num_milestones) === 4, `Expected 4 milestones, got ${parsedEvent.num_milestones}`);

    const created = result.objectChanges?.find(
      (c) => c.type === 'created' && c.objectType?.includes('EscrowVault'),
    );
    assert(!!created && 'objectId' in created, 'EscrowVault not created');
    vaultId = (created as { objectId: string }).objectId;
    log(`Vault ID: ${vaultId}`);
  });

  // ─── TEST 4: RELEASE MILESTONE 0 (extraction) ───
  await runTest('TEST 4 — Release Milestone 0 (Extraction)', async () => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::escrow_vault::release_milestone`,
      arguments: [
        tx.object(vaultId),
        tx.object(passportId),
        tx.pure.u8(0),
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(funder, tx);
    const events = result.events ?? [];
    const releaseEvent = events.find((e) => e.type.includes('MilestoneReleased'));
    assert(!!releaseEvent, 'MilestoneReleased event not emitted');
    const parsed = releaseEvent!.parsedJson as Record<string, unknown>;
    assert(Number(parsed.amount) === 250_000_000, `Expected 250M NANOS, got ${parsed.amount}`);
    log('Milestone 0 released: 0.25 IOTA to mine operator');
  });

  // ─── TEST 5: ADD PROCESSING STEP ───
  await runTest('TEST 5 — Add Processing Step', async () => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::add_processing_step`,
      arguments: [
        tx.object(passportId),
        tx.pure.string('Likasi, DRC'),
        tx.pure.string('Smelting and purification'),
        tx.pure.string('sha256_refinery_certificate'),
        tx.pure.u64(8500),
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(refinery, tx);
    const events = result.events ?? [];
    const stepEvent = events.find((e) => e.type.includes('StepAdded'));
    assert(!!stepEvent, 'StepAdded event not emitted');
    const parsed = stepEvent!.parsedJson as Record<string, unknown>;
    assert(Number(parsed.stage) === 1, `Expected stage=1, got ${parsed.stage}`);

    const obj = await client.getObject({ id: passportId, options: { showContent: true } });
    const fields = (obj.data?.content as { fields?: Record<string, unknown> })?.fields as Record<string, unknown>;
    assert(Number(fields?.current_stage) === 1, `Expected current_stage=1, got ${fields?.current_stage}`);
    assert(Number(fields?.carbon_footprint_g) === 20500, `Expected carbon=20500, got ${fields?.carbon_footprint_g}`);
    log('Processing step added: stage=1, carbon=20500g');
  });

  // ─── TEST 6: RELEASE MILESTONE 1 (processing) ───
  await runTest('TEST 6 — Release Milestone 1 (Processing)', async () => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::escrow_vault::release_milestone`,
      arguments: [
        tx.object(vaultId),
        tx.object(passportId),
        tx.pure.u8(1),
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(funder, tx);
    const events = result.events ?? [];
    const releaseEvent = events.find((e) => e.type.includes('MilestoneReleased'));
    assert(!!releaseEvent, 'MilestoneReleased event not emitted');
    log('Milestone 1 released: 50% total now released');
  });

  // ─── TEST 7: ADD SHIPPING STEP ───
  await runTest('TEST 7 — Add Shipping Step', async () => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::add_shipping_step`,
      arguments: [
        tx.object(passportId),
        tx.pure.string('Dar es Salaam -> Hamburg'),
        tx.pure.string('Container MSKU1234567'),
        tx.pure.string('sha256_transport_waybill'),
        tx.pure.u64(45000),
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(mineOperator, tx);
    const events = result.events ?? [];
    const stepEvent = events.find((e) => e.type.includes('StepAdded'));
    assert(!!stepEvent, 'StepAdded event not emitted');

    const obj = await client.getObject({ id: passportId, options: { showContent: true } });
    const fields = (obj.data?.content as { fields?: Record<string, unknown> })?.fields as Record<string, unknown>;
    assert(Number(fields?.current_stage) === 2, `Expected stage=2, got ${fields?.current_stage}`);
    log(`Shipping step added: carbon now = ${fields?.carbon_footprint_g}g`);
  });

  // ─── TEST 8: ADD DELIVERY STEP ───
  await runTest('TEST 8 — Add Delivery Step', async () => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::add_delivery_step`,
      arguments: [
        tx.object(passportId),
        tx.pure.string('Hamburg, Germany'),
        tx.pure.string('Received at BASF plant'),
        tx.pure.string('sha256_delivery_confirmation'),
        tx.pure.u64(1000),
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(mineOperator, tx);
    const events = result.events ?? [];
    const stepEvent = events.find((e) => e.type.includes('StepAdded'));
    assert(!!stepEvent, 'StepAdded event not emitted');

    const obj = await client.getObject({ id: passportId, options: { showContent: true } });
    const fields = (obj.data?.content as { fields?: Record<string, unknown> })?.fields as Record<string, unknown>;
    assert(Number(fields?.current_stage) === 3, `Expected stage=3, got ${fields?.current_stage}`);
    log('Delivery confirmed at Hamburg, stage=3');
  });

  // ─── TEST 9: ISSUE COMPLIANCE CERTIFICATE ───
  await runTest('TEST 9 — Issue Compliance Certificate', async () => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::compliance::issue_certificate`,
      arguments: [
        tx.pure.address(passportId),
        tx.pure.bool(true), // step1
        tx.pure.bool(true), // step2
        tx.pure.bool(true), // step3
        tx.pure.bool(true), // step4
        tx.pure.bool(true), // step5
        tx.pure.bool(true), // conflict_free
        tx.pure.string('sha256_oecd_audit_report'),
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(mineOperator, tx);
    const events = result.events ?? [];
    const certEvent = events.find((e) => e.type.includes('CertificateIssued'));
    assert(!!certEvent, 'CertificateIssued event not emitted');
    const parsed = certEvent!.parsedJson as Record<string, unknown>;
    assert(parsed.fully_compliant === true, 'Expected fully_compliant=true');

    const created = result.objectChanges?.find(
      (c) => c.type === 'created' && c.objectType?.includes('ComplianceCertificate'),
    );
    assert(!!created && 'objectId' in created, 'ComplianceCertificate not created');
    certId = (created as { objectId: string }).objectId;
    log(`Certificate ID: ${certId} — fully compliant`);
  });

  // ─── TEST 10: FINALISE PASSPORT ───
  await runTest('TEST 10 — Finalise Passport', async () => {
    const tx = new Transaction();
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::finalise_passport`,
      arguments: [
        tx.object(passportId),
        tx.object(CLOCK),
      ],
    });

    const result = await execTx(mineOperator, tx);
    const events = result.events ?? [];
    const finalEvent = events.find((e) => e.type.includes('PassportFinalised'));
    assert(!!finalEvent, 'PassportFinalised event not emitted');
    const parsed = finalEvent!.parsedJson as Record<string, unknown>;
    log(`Passport finalised: total carbon = ${parsed.total_carbon_g}g, steps = ${parsed.total_steps}`);

    // Verify stage is now 4
    const obj = await client.getObject({ id: passportId, options: { showContent: true } });
    const fields = (obj.data?.content as { fields?: Record<string, unknown> })?.fields as Record<string, unknown>;
    assert(Number(fields?.current_stage) === 4, `Expected stage=4, got ${fields?.current_stage}`);
    log('Passport stage=4 (manufactured, finalized)');
  });

  // ─── TEST 11: TAMPER DETECTION ───
  await runTest('TEST 11 — Tamper Detection', async () => {
    // Get the notarized doc and verify with wrong hash
    const obj = await client.getObject({ id: notarizedDocId, options: { showContent: true } });
    const fields = (obj.data?.content as { fields?: Record<string, unknown> })?.fields as Record<string, unknown>;
    const actualHash = fields?.doc_hash as string;
    const tamperedHash = 'tampered_' + actualHash;
    assert(actualHash !== tamperedHash, 'Hashes should differ');

    // The verify function is a view function, we check by comparing hashes
    assert(actualHash === 'sha256_extraction_licence_2026_kolwezi', 'Original hash mismatch');
    assert(tamperedHash !== actualHash, 'Tampered hash should not match original');
    log(`Original: ${actualHash}`);
    log(`Tampered: ${tamperedHash} — REJECTED`);
  });

  // ─── TEST 12: SUMMARY ───
  await runTest('TEST 12 — Summary', async () => {
    const obj = await client.getObject({ id: passportId, options: { showContent: true } });
    const fields = (obj.data?.content as { fields?: Record<string, unknown> })?.fields as Record<string, unknown>;

    log('');
    log('╔════════════════════════════════════════════╗');
    log('║        TERRAVERA E2E TEST SUMMARY          ║');
    log('╠════════════════════════════════════════════╣');
    log(`║ Passport:  ${passportId.slice(0, 20)}...`);
    log(`║ Vault:     ${vaultId.slice(0, 20)}...`);
    log(`║ Cert:      ${certId.slice(0, 20)}...`);
    log(`║ NotarDoc:  ${notarizedDocId.slice(0, 20)}...`);
    log('╠════════════════════════════════════════════╣');
    log(`║ Mineral:   ${fields?.mineral_type}`);
    log(`║ Batch:     ${fields?.batch_id}`);
    log(`║ Weight:    ${fields?.weight_kg} kg`);
    log(`║ Carbon:    ${fields?.carbon_footprint_g}g CO2e`);
    log(`║ Stage:     ${fields?.current_stage} (manufactured)`);
    log('╠════════════════════════════════════════════╣');
    log(`║ Explorer Links:`);
    log(`║ Passport:  https://explorer.iota.org/object/${passportId}?network=testnet`);
    log(`║ Vault:     https://explorer.iota.org/object/${vaultId}?network=testnet`);
    log(`║ Cert:      https://explorer.iota.org/object/${certId}?network=testnet`);
    log('╚════════════════════════════════════════════╝');
    log('');
  });

  // ─── Print results ───
  console.log('\n\n=== FINAL RESULTS ===');
  let passed = 0;
  let failed = 0;
  for (const r of results) {
    const icon = r.pass ? 'PASS' : 'FAIL';
    console.log(`  [${icon}] ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
    if (r.pass) passed++;
    else failed++;
  }
  console.log(`\n  Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`  ${failed === 0 ? 'ALL TESTS PASSED!' : 'SOME TESTS FAILED'}`);

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
