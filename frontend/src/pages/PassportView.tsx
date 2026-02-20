import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useIotaClient } from '@iota/dapp-kit';
import { SupplyChainTimeline } from '../components/SupplyChainTimeline';
import { CarbonChart } from '../components/CarbonChart';
import { QRGenerator } from '../components/QRGenerator';
import { STAGE_NAMES, explorerObjectUrl } from '../config/constants';

interface PassportData {
  mineral_type: string;
  batch_id: string;
  weight_kg: number;
  origin_country: string;
  origin_mine: string;
  extraction_date: number;
  current_stage: number;
  conflict_free: boolean;
  carbon_footprint_g: number;
  steps: Array<{
    stage: number;
    actor: string;
    location: string;
    description: string;
    doc_hash: string;
    carbon_added_g: number;
    timestamp: number;
  }>;
}

export function PassportView() {
  const { id } = useParams<{ id: string }>();
  const client = useIotaClient();
  const [passport, setPassport] = useState<PassportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    client
      .getObject({ id, options: { showContent: true } })
      .then((res) => {
        const fields = (res.data?.content as { fields?: Record<string, unknown> })?.fields as unknown as PassportData;
        if (fields) setPassport(fields);
      })
      .finally(() => setLoading(false));
  }, [id, client]);

  if (loading) return <div className="text-center py-12">Loading passport...</div>;
  if (!passport) return <div className="text-center py-12 text-red-500">Passport not found</div>;

  const countryFlag = (code: string) => {
    const base = 127397;
    return String.fromCodePoint(...[...code.toUpperCase()].map(c => base + c.charCodeAt(0)));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Hero */}
      <div className="bg-white p-6 rounded-lg border">
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-3xl">{countryFlag(passport.origin_country)}</span>
              <div>
                <h1 className="text-2xl font-bold capitalize">{passport.mineral_type}</h1>
                <p className="text-gray-500 text-sm font-mono">{passport.batch_id}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-gray-400">Weight</p>
                <p className="font-semibold">{passport.weight_kg} kg</p>
              </div>
              <div>
                <p className="text-gray-400">Origin</p>
                <p className="font-semibold">{passport.origin_mine}</p>
              </div>
              <div>
                <p className="text-gray-400">Stage</p>
                <p className="font-semibold">{STAGE_NAMES[passport.current_stage]}</p>
              </div>
            </div>
            <div className="mt-2 flex gap-2">
              {passport.conflict_free ? (
                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">Conflict-Free</span>
              ) : (
                <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full">Not Verified</span>
              )}
            </div>
          </div>
          {id && <QRGenerator objectId={id} />}
        </div>
        <div className="mt-2">
          <a
            href={explorerObjectUrl(id!)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-600 text-xs hover:underline"
          >
            View on IOTA Explorer
          </a>
        </div>
      </div>

      {/* Timeline & Carbon side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg border">
          <h2 className="font-semibold mb-4">Supply Chain Journey</h2>
          <SupplyChainTimeline steps={passport.steps} currentStage={passport.current_stage} />
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <CarbonChart steps={passport.steps} totalCarbon={passport.carbon_footprint_g} />
        </div>
      </div>
    </div>
  );
}
