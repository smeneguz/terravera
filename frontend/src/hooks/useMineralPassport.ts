import { useSignAndExecuteTransaction, useIotaClient, useCurrentAccount } from '@iota/dapp-kit';
import { Transaction } from '@iota/iota-sdk/transactions';
import { PACKAGE_ID, PASSPORT_REGISTRY_ID, CLOCK_OBJECT_ID, GAS_BUDGET } from '../config/constants';

export function useMineralPassport() {
  const client = useIotaClient();
  const account = useCurrentAccount();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  async function createPassport(params: {
    mineralType: string;
    batchId: string;
    weightKg: number;
    originCountry: string;
    originMine: string;
    conflictFree: boolean;
    initialCarbonG: number;
    docHash: string;
  }) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::create_passport`,
      arguments: [
        tx.object(PASSPORT_REGISTRY_ID),
        tx.pure.string(params.mineralType),
        tx.pure.string(params.batchId),
        tx.pure.u64(params.weightKg),
        tx.pure.string(params.originCountry),
        tx.pure.string(params.originMine),
        tx.pure.bool(params.conflictFree),
        tx.pure.u64(params.initialCarbonG),
        tx.pure.string(params.docHash),
        tx.object(CLOCK_OBJECT_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  }

  async function addProcessingStep(params: {
    passportId: string;
    location: string;
    description: string;
    docHash: string;
    carbonAddedG: number;
  }) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::add_processing_step`,
      arguments: [
        tx.object(params.passportId),
        tx.pure.string(params.location),
        tx.pure.string(params.description),
        tx.pure.string(params.docHash),
        tx.pure.u64(params.carbonAddedG),
        tx.object(CLOCK_OBJECT_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  }

  async function addShippingStep(params: {
    passportId: string;
    location: string;
    description: string;
    docHash: string;
    carbonAddedG: number;
  }) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::add_shipping_step`,
      arguments: [
        tx.object(params.passportId),
        tx.pure.string(params.location),
        tx.pure.string(params.description),
        tx.pure.string(params.docHash),
        tx.pure.u64(params.carbonAddedG),
        tx.object(CLOCK_OBJECT_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  }

  async function addDeliveryStep(params: {
    passportId: string;
    location: string;
    description: string;
    docHash: string;
    carbonAddedG: number;
  }) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::add_delivery_step`,
      arguments: [
        tx.object(params.passportId),
        tx.pure.string(params.location),
        tx.pure.string(params.description),
        tx.pure.string(params.docHash),
        tx.pure.u64(params.carbonAddedG),
        tx.object(CLOCK_OBJECT_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  }

  async function finalisePassport(passportId: string) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);
    tx.moveCall({
      target: `${PACKAGE_ID}::mineral_passport::finalise_passport`,
      arguments: [
        tx.object(passportId),
        tx.object(CLOCK_OBJECT_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  }

  async function getPassport(passportId: string) {
    return client.getObject({
      id: passportId,
      options: { showContent: true, showType: true },
    });
  }

  async function getOwnedPassports() {
    if (!account?.address) return [];
    const objects = await client.getOwnedObjects({
      owner: account.address,
      filter: { StructType: `${PACKAGE_ID}::mineral_passport::MineralPassport` },
      options: { showContent: true },
    });
    return objects.data;
  }

  return {
    createPassport,
    addProcessingStep,
    addShippingStep,
    addDeliveryStep,
    finalisePassport,
    getPassport,
    getOwnedPassports,
  };
}
