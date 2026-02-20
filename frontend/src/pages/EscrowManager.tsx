import { useState } from 'react';
import { ConnectButton, useIotaClient } from '@iota/dapp-kit';
import { useEscrow } from '../hooks/useEscrow';
import { EscrowProgressBar } from '../components/EscrowProgressBar';
import { STAGE_NAMES, explorerObjectUrl } from '../config/constants';

export function EscrowManager() {
  const client = useIotaClient();
  const { createEscrow, releaseMilestone } = useEscrow();

  const [passportId, setPassportId] = useState('');
  const [beneficiary, setBeneficiary] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [milestoneConfig, setMilestoneConfig] = useState([
    { stage: 0, pct: 25 },
    { stage: 1, pct: 25 },
    { stage: 2, pct: 25 },
    { stage: 3, pct: 25 },
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  // Release milestone state
  const [releaseVaultId, setReleaseVaultId] = useState('');
  const [releasePassportId, setReleasePassportId] = useState('');
  const [releaseStage, setReleaseStage] = useState(0);

  async function handleCreateEscrow(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const total = Math.floor(Number(totalAmount) * 1_000_000_000);
      const stages = milestoneConfig.map(m => m.stage);
      const amounts = milestoneConfig.map(m => Math.floor((m.pct / 100) * total));
      // Adjust last amount to account for rounding
      const sum = amounts.reduce((a, b) => a + b, 0);
      amounts[amounts.length - 1] += total - sum;

      const res = await createEscrow({
        passportId,
        beneficiary,
        milestoneStages: stages,
        milestoneAmounts: amounts,
        totalAmount: total,
      });
      const digest = 'digest' in res ? res.digest : '';
      await client.waitForTransaction({ digest });
      const txDetails = await client.getTransactionBlock({
        digest,
        options: { showObjectChanges: true },
      });
      const created = txDetails.objectChanges?.find(
        (c) => c.type === 'created' && c.objectType?.includes('EscrowVault'),
      );
      const vaultId = created && 'objectId' in created ? created.objectId : undefined;
      setResult(vaultId ?? `TX: ${digest}`);
    } catch (err) {
      setResult(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleRelease() {
    setLoading(true);
    try {
      await releaseMilestone({
        vaultId: releaseVaultId,
        passportId: releasePassportId,
        stage: releaseStage,
      });
      setResult(`Milestone ${STAGE_NAMES[releaseStage]} released!`);
    } catch (err) {
      setResult(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Escrow Manager</h1>
          <p className="text-gray-500 text-sm">Milestone-based trade finance</p>
        </div>
        <ConnectButton />
      </div>

      {/* Create Escrow */}
      <form onSubmit={handleCreateEscrow} className="bg-white p-6 rounded-lg border space-y-4">
        <h2 className="text-lg font-semibold">Create New Escrow</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Passport Object ID</label>
          <input
            type="text"
            value={passportId}
            onChange={(e) => setPassportId(e.target.value)}
            required
            placeholder="0x..."
            className="w-full border rounded px-3 py-2 text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Beneficiary Address</label>
          <input
            type="text"
            value={beneficiary}
            onChange={(e) => setBeneficiary(e.target.value)}
            required
            placeholder="0x..."
            className="w-full border rounded px-3 py-2 text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Total Amount (IOTA)</label>
          <input
            type="number"
            step="0.01"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            required
            className="w-full border rounded px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Milestone Configuration</label>
          <div className="space-y-2">
            {milestoneConfig.map((m, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-sm w-24">{STAGE_NAMES[m.stage]}</span>
                <input
                  type="number"
                  value={m.pct}
                  onChange={(e) => {
                    const updated = [...milestoneConfig];
                    updated[i] = { ...m, pct: Number(e.target.value) };
                    setMilestoneConfig(updated);
                  }}
                  className="border rounded px-2 py-1 text-sm w-20"
                />
                <span className="text-sm text-gray-500">%</span>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-emerald-600 text-white py-2 rounded font-medium hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Create Escrow'}
        </button>
      </form>

      {/* Release Milestone */}
      <div className="bg-white p-6 rounded-lg border space-y-4">
        <h2 className="text-lg font-semibold">Release Milestone</h2>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Vault Object ID</label>
          <input
            type="text"
            value={releaseVaultId}
            onChange={(e) => setReleaseVaultId(e.target.value)}
            placeholder="0x..."
            className="w-full border rounded px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Passport Object ID</label>
          <input
            type="text"
            value={releasePassportId}
            onChange={(e) => setReleasePassportId(e.target.value)}
            placeholder="0x..."
            className="w-full border rounded px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Stage to Release</label>
          <select
            value={releaseStage}
            onChange={(e) => setReleaseStage(Number(e.target.value))}
            className="w-full border rounded px-3 py-2 text-sm"
          >
            {[0, 1, 2, 3].map(s => (
              <option key={s} value={s}>{STAGE_NAMES[s]}</option>
            ))}
          </select>
        </div>
        <button
          onClick={handleRelease}
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Releasing...' : 'Release Milestone'}
        </button>
      </div>

      {/* Demo preview */}
      <div className="bg-white p-6 rounded-lg border">
        <EscrowProgressBar
          milestones={milestoneConfig.map(m => ({
            stage: m.stage,
            amount: Math.floor((m.pct / 100) * Number(totalAmount || 0) * 1_000_000_000),
            released: false,
          }))}
          totalAmount={Math.floor(Number(totalAmount || 0) * 1_000_000_000)}
          releasedAmount={0}
          status={0}
        />
      </div>

      {result && (
        <div className="p-3 bg-gray-50 rounded text-sm">
          <p className="font-medium">Result:</p>
          <p className="font-mono text-xs break-all">{result}</p>
          {result.startsWith('0x') && (
            <a
              href={explorerObjectUrl(result)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 text-xs hover:underline"
            >
              View on Explorer
            </a>
          )}
        </div>
      )}
    </div>
  );
}
