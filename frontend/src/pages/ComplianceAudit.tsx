import { useState } from 'react';
import { ConnectButton, useIotaClient } from '@iota/dapp-kit';
import { useCompliance } from '../hooks/useCompliance';
import { useNotarization } from '../hooks/useNotarization';
import { DocumentUpload } from '../components/DocumentUpload';
import { ComplianceBadge } from '../components/ComplianceBadge';
import { explorerObjectUrl } from '../config/constants';

export function ComplianceAudit() {
  const client = useIotaClient();
  const { issueCertificate } = useCompliance();
  const { notarize } = useNotarization();

  const [passportId, setPassportId] = useState('');
  const [step1, setStep1] = useState(false);
  const [step2, setStep2] = useState(false);
  const [step3, setStep3] = useState(false);
  const [step4, setStep4] = useState(false);
  const [step5, setStep5] = useState(false);
  const [conflictFree, setConflictFree] = useState(false);
  const [docHash, setDocHash] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await issueCertificate({
        passportId,
        step1, step2, step3, step4, step5,
        conflictFree,
        docHash: docHash || 'no_doc_uploaded',
      });
      const digest = 'digest' in res ? res.digest : '';
      await client.waitForTransaction({ digest });
      const txDetails = await client.getTransactionBlock({
        digest,
        options: { showObjectChanges: true },
      });
      const created = txDetails.objectChanges?.find(
        (c) => c.type === 'created' && c.objectType?.includes('ComplianceCertificate'),
      );
      const certId = created && 'objectId' in created ? created.objectId : undefined;
      setResult(certId ?? `TX: ${digest}`);

      if (certId && docHash) {
        await notarize({
          docHash,
          docType: 'oecd_audit',
          passportId,
        });
      }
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
          <h1 className="text-2xl font-bold">Compliance Audit</h1>
          <p className="text-gray-500 text-sm">Issue OECD Due Diligence certificates</p>
        </div>
        <ConnectButton />
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg border space-y-4">
        <h2 className="text-lg font-semibold">Issue Compliance Certificate</h2>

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

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">OECD Due Diligence Steps</label>
          {[
            { label: 'Step 1: Management systems established', value: step1, set: setStep1 },
            { label: 'Step 2: Supply chain risks identified & assessed', value: step2, set: setStep2 },
            { label: 'Step 3: Risk mitigation strategy designed & implemented', value: step3, set: setStep3 },
            { label: 'Step 4: Independent third-party audit completed', value: step4, set: setStep4 },
            { label: 'Step 5: Annual report on due diligence published', value: step5, set: setStep5 },
          ].map((s, i) => (
            <label key={i} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={s.value}
                onChange={(e) => s.set(e.target.checked)}
                className="rounded"
              />
              {s.label}
            </label>
          ))}
          <label className="flex items-center gap-2 text-sm mt-2 pt-2 border-t">
            <input
              type="checkbox"
              checked={conflictFree}
              onChange={(e) => setConflictFree(e.target.checked)}
              className="rounded"
            />
            Conflict-free certification
          </label>
        </div>

        <DocumentUpload
          onHashComputed={setDocHash}
          label="Upload Audit Report"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-emerald-600 text-white py-2 rounded font-medium hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? 'Issuing...' : 'Issue Certificate on IOTA'}
        </button>
      </form>

      {/* Preview */}
      <div className="bg-white p-6 rounded-lg border">
        <ComplianceBadge
          step1={step1}
          step2={step2}
          step3={step3}
          step4={step4}
          step5={step5}
          conflictFree={conflictFree}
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
