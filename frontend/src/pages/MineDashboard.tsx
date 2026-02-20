import { useState } from 'react';
import { ConnectButton, useCurrentAccount, useIotaClient } from '@iota/dapp-kit';
import { useMineralPassport } from '../hooks/useMineralPassport';
import { useNotarization } from '../hooks/useNotarization';
import { DocumentUpload } from '../components/DocumentUpload';
import { MINERAL_TYPES, explorerObjectUrl } from '../config/constants';

export function MineDashboard() {
  const account = useCurrentAccount();
  const client = useIotaClient();
  const { createPassport } = useMineralPassport();
  const { notarize } = useNotarization();

  const [mineralType, setMineralType] = useState<string>(MINERAL_TYPES[0]);
  const [batchId, setBatchId] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [originCountry, setOriginCountry] = useState('');
  const [originMine, setOriginMine] = useState('');
  const [conflictFree, setConflictFree] = useState(false);
  const [initialCarbonG, setInitialCarbonG] = useState('');
  const [docHash, setDocHash] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!docHash) return alert('Please upload an extraction licence first.');
    setLoading(true);
    setResult(null);
    try {
      const res = await createPassport({
        mineralType,
        batchId: batchId || `${mineralType.toUpperCase().slice(0, 3)}-${Date.now()}`,
        weightKg: Number(weightKg),
        originCountry,
        originMine,
        conflictFree,
        initialCarbonG: Number(initialCarbonG),
        docHash,
      });
      const digest = 'digest' in res ? res.digest : '';
      await client.waitForTransaction({ digest });
      const txDetails = await client.getTransactionBlock({
        digest,
        options: { showObjectChanges: true },
      });
      const created = txDetails.objectChanges?.find(
        (c) => c.type === 'created' && c.objectType?.includes('MineralPassport'),
      );
      const passportId = created && 'objectId' in created ? created.objectId : undefined;
      setResult(passportId ?? `TX: ${digest}`);

      if (passportId) {
        await notarize({
          docHash,
          docType: 'extraction_licence',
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
          <h1 className="text-2xl font-bold">Mine Dashboard</h1>
          <p className="text-gray-500 text-sm">Register mineral batches at the point of extraction</p>
        </div>
        <ConnectButton />
      </div>

      {!account ? (
        <div className="text-center py-12 text-gray-400">
          Connect your wallet to register batches
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-lg border">
          <h2 className="text-lg font-semibold">Register New Batch</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mineral Type</label>
              <select
                value={mineralType}
                onChange={(e) => setMineralType(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm"
              >
                {MINERAL_TYPES.map((m) => (
                  <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Batch ID (optional)</label>
              <input
                type="text"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                placeholder="Auto-generated if empty"
                className="w-full border rounded px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
                className="w-full border rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Initial Carbon (g CO2)</label>
              <input
                type="number"
                value={initialCarbonG}
                onChange={(e) => setInitialCarbonG(e.target.value)}
                required
                className="w-full border rounded px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Origin Country (ISO)</label>
              <input
                type="text"
                value={originCountry}
                onChange={(e) => setOriginCountry(e.target.value)}
                placeholder="e.g., CD"
                required
                maxLength={2}
                className="w-full border rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mine Name</label>
              <input
                type="text"
                value={originMine}
                onChange={(e) => setOriginMine(e.target.value)}
                required
                className="w-full border rounded px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="conflictFree"
              checked={conflictFree}
              onChange={(e) => setConflictFree(e.target.checked)}
              className="rounded"
            />
            <label htmlFor="conflictFree" className="text-sm">
              I declare this batch is conflict-free per OECD Due Diligence Guidance
            </label>
          </div>

          <DocumentUpload
            onHashComputed={setDocHash}
            label="Upload Extraction Licence"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 text-white py-2 rounded font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? 'Registering...' : 'Register Batch on IOTA'}
          </button>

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
        </form>
      )}
    </div>
  );
}
