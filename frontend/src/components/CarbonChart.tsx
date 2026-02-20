import { STAGE_NAMES } from '../config/constants';

interface Step {
  stage: number;
  carbon_added_g: number;
  location: string;
}

interface Props {
  steps: Step[];
  totalCarbon: number;
}

const COLORS = ['#f59e0b', '#3b82f6', '#8b5cf6', '#22c55e', '#047857'];

export function CarbonChart({ steps, totalCarbon }: Props) {
  if (totalCarbon === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Carbon Footprint</h3>
        <span className="text-sm text-gray-500">{(totalCarbon / 1000).toFixed(1)} kg CO2e</span>
      </div>
      <div className="flex h-6 rounded-full overflow-hidden bg-gray-100">
        {steps.map((step, i) => {
          const width = (step.carbon_added_g / totalCarbon) * 100;
          return (
            <div
              key={i}
              className="h-full transition-all"
              style={{ width: `${width}%`, backgroundColor: COLORS[step.stage] ?? '#6b7280' }}
              title={`${STAGE_NAMES[step.stage]}: ${step.carbon_added_g}g CO2`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap gap-3 text-xs">
        {steps.map((step, i) => (
          <div key={i} className="flex items-center gap-1">
            <div
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: COLORS[step.stage] ?? '#6b7280' }}
            />
            <span>{STAGE_NAMES[step.stage]}: {step.carbon_added_g}g</span>
          </div>
        ))}
      </div>
    </div>
  );
}
