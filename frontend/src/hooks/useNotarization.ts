import { useSignAndExecuteTransaction } from '@iota/dapp-kit';
import { Transaction } from '@iota/iota-sdk/transactions';
import { PACKAGE_ID, CLOCK_OBJECT_ID, GAS_BUDGET } from '../config/constants';

export function useNotarization() {
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  async function notarize(params: {
    docHash: string;
    docType: string;
    passportId: string;
  }) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);
    tx.moveCall({
      target: `${PACKAGE_ID}::notarization::notarize`,
      arguments: [
        tx.pure.string(params.docHash),
        tx.pure.string(params.docType),
        tx.pure.address(params.passportId),
        tx.object(CLOCK_OBJECT_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  }

  return { notarize };
}

export async function computeSHA256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
