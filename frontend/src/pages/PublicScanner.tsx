import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useIotaClient } from '@iota/dapp-kit';
import { SupplyChainTimeline } from '../components/SupplyChainTimeline';
import { CarbonChart } from '../components/CarbonChart';
import { STAGE_NAMES, explorerObjectUrl } from '../config/constants';

export function PublicScanner() {
  const client = useIotaClient();
  const [searchParams] = useSearchParams();
  const prefilledId = searchParams.get('id') ?? '';

  const [objectId, setObjectId] = useState(prefilledId);
  const [passport, setPassport] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLookup() {
    if (!objectId) return;
    setLoading(true);
    setError(null);
    setPassport(null);
    try {
      const res = await client.getObject({
        id: objectId,
        options: { showContent: true, showType: true },
      });
      const fields = (res.data?.content as { fields?: Record<string, unknown> })?.fields;
      if (!fields) throw new Error('Object not found or not a MineralPassport');
      setPassport(fields);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  const p = passport as Record<string, unknown> | null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Public Scanner</h1>
        <p className="text-gray-500 text-sm">Verify mineral passport for regulators, customs, and consumers</p>
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <div className="flex gap-2">
          <input
            type="text"
            value={objectId}
            onChange={(e) => setObjectId(e.target.value)}
            placeholder="Enter Passport Object ID (0x...)"
            className="flex-1 border rounded px-3 py-2 text-sm font-mono"
          />
          <button
            onClick={handleLookup}
            disabled={loading}
            className="bg-emerald-600 text-white px-6 py-2 rounded font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Verify'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg border border-red-200 text-sm">
          {error}
        </div>
      )}

      {p && (
        <>
          {/* Hero */}
          <div className="bg-white p-6 rounded-lg border">
            <h2 className="text-xl font-bold capitalize">{p.mineral_type as string}</h2>
            <p className="text-gray-500 font-mono text-sm">{p.batch_id as string}</p>
            <div className="mt-4 grid grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-400">Weight</p>
                <p className="font-semibold">{p.weight_kg as number} kg</p>
              </div>
              <div>
                <p className="text-gray-400">Origin</p>
                <p className="font-semibold">{p.origin_mine as string}</p>
              </div>
              <div>
                <p className="text-gray-400">Country</p>
                <p className="font-semibold">{p.origin_country as string}</p>
              </div>
              <div>
                <p className="text-gray-400">Stage</p>
                <p className="font-semibold">{STAGE_NAMES[p.current_stage as number]}</p>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              {p.conflict_free ? (
                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">Conflict-Free</span>
              ) : (
                <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full">Not Verified</span>
              )}
              <a
                href={explorerObjectUrl(objectId)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-600 text-xs hover:underline"
              >
                View on Explorer
              </a>
            </div>
          </div>

          {/* Timeline */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg border">
              <h3 className="font-semibold mb-4">Supply Chain Journey</h3>
              <SupplyChainTimeline
                steps={(p.steps as unknown[]) as Array<{ stage: number; actor: string; location: string; description: string; doc_hash: string; carbon_added_g: number; timestamp: number; }>}
                currentStage={p.current_stage as number}
              />
            </div>
            <div className="bg-white p-6 rounded-lg border">
              <CarbonChart
                steps={(p.steps as unknown[]) as Array<{ stage: number; carbon_added_g: number; location: string }>}
                totalCarbon={p.carbon_footprint_g as number}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
