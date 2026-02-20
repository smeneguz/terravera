import { STAGE_NAMES } from '../config/constants';

interface Milestone {
  stage: number;
  amount: number;
  released: boolean;
}

interface Props {
  milestones: Milestone[];
  totalAmount: number;
  releasedAmount: number;
  status: number;
}

export function EscrowProgressBar({ milestones, totalAmount, releasedAmount, status }: Props) {
  const percentage = totalAmount > 0 ? (releasedAmount / totalAmount) * 100 : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Escrow Progress</h3>
        <span className="text-xs text-gray-500">
          {status === 0 ? 'Active' : status === 1 ? 'Completed' : 'Cancelled'}
        </span>
      </div>
      <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-green-500 transition-all rounded-full"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="text-xs text-gray-500">
        {(releasedAmount / 1_000_000_000).toFixed(2)} / {(totalAmount / 1_000_000_000).toFixed(2)} IOTA released ({percentage.toFixed(0)}%)
      </p>
      <div className="grid grid-cols-2 gap-2">
        {milestones.map((m, i) => (
          <div
            key={i}
            className={`p-2 rounded text-xs border ${
              m.released ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-gray-50'
            }`}
          >
            <div className="font-medium">{STAGE_NAMES[m.stage]}</div>
            <div className="text-gray-500">
              {(m.amount / 1_000_000_000).toFixed(2)} IOTA
              {m.released ? ' (Released)' : ' (Locked)'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
