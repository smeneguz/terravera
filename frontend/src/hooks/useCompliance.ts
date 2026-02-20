import { useSignAndExecuteTransaction, useIotaClient } from '@iota/dapp-kit';
import { Transaction } from '@iota/iota-sdk/transactions';
import { PACKAGE_ID, CLOCK_OBJECT_ID, GAS_BUDGET } from '../config/constants';

export function useCompliance() {
  const client = useIotaClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  async function issueCertificate(params: {
    passportId: string;
    step1: boolean;
    step2: boolean;
    step3: boolean;
    step4: boolean;
    step5: boolean;
    conflictFree: boolean;
    docHash: string;
  }) {
    const tx = new Transaction();
    tx.setGasBudget(GAS_BUDGET);
    tx.moveCall({
      target: `${PACKAGE_ID}::compliance::issue_certificate`,
      arguments: [
        tx.pure.address(params.passportId),
        tx.pure.bool(params.step1),
        tx.pure.bool(params.step2),
        tx.pure.bool(params.step3),
        tx.pure.bool(params.step4),
        tx.pure.bool(params.step5),
        tx.pure.bool(params.conflictFree),
        tx.pure.string(params.docHash),
        tx.object(CLOCK_OBJECT_ID),
      ],
    });
    return signAndExecute({ transaction: tx });
  }

  async function getCertificate(certId: string) {
    return client.getObject({
      id: certId,
      options: { showContent: true },
    });
  }

  return { issueCertificate, getCertificate };
}
