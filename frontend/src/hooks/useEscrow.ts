import { useSignAndExecuteTransaction } from '@iota/dapp-kit';
import { Transaction } from '@iota/iota-sdk/transactions';
import { bcs } from '@iota/iota-sdk/bcs';
import { PACKAGE_ID, CLOCK_OBJECT_ID, GAS_BUDGET } from '../config/constants';

export function useEscrow() {
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  async function createEscrow(params: {
    passportId: string;
    beneficiary: string;
    milestoneStages: number[];
    milestoneAmounts: number[];
    totalAmount: number;
  }) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);

    const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(params.totalAmount)]);
    tx.moveCall({
      target: `${PACKAGE_ID}::escrow_vault::create_escrow`,
      arguments: [
        tx.pure.address(params.passportId),
        tx.pure.address(params.beneficiary),
        tx.pure(bcs.vector(bcs.u8()).serialize(params.milestoneStages)),
        tx.pure(bcs.vector(bcs.u64()).serialize(params.milestoneAmounts)),
        coin,
        tx.object(CLOCK_OBJECT_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  }

  async function releaseMilestone(params: {
    vaultId: string;
    passportId: string;
    stage: number;
  }) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);
    tx.moveCall({
      target: `${PACKAGE_ID}::escrow_vault::release_milestone`,
      arguments: [
        tx.object(params.vaultId),
        tx.object(params.passportId),
        tx.pure.u8(params.stage),
        tx.object(CLOCK_OBJECT_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  }

  async function cancelEscrow(vaultId: string) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);
    tx.moveCall({
      target: `${PACKAGE_ID}::escrow_vault::cancel_escrow`,
      arguments: [tx.object(vaultId)],
    });
    return signAndExecute({ transaction: tx });
  }

  return { createEscrow, releaseMilestone, cancelEscrow };
}
