import { STAGE_NAMES } from '../config/constants';

interface Step {
  stage: number;
  actor: string;
  location: string;
  description: string;
  doc_hash: string;
  carbon_added_g: number;
  timestamp: number;
}

interface Props {
  steps: Step[];
  currentStage: number;
}

export function SupplyChainTimeline({ steps, currentStage }: Props) {
  const allStages = [0, 1, 2, 3, 4];

  return (
    <div className="space-y-0">
      {allStages.map((stage) => {
        const step = steps.find((s) => s.stage === stage);
        const isCompleted = stage < currentStage || (stage === currentStage && stage === 4);
        const isCurrent = stage === currentStage && stage !== 4;
        const isPending = stage > currentStage;

        let dotColor = 'bg-gray-300';
        let lineColor = 'bg-gray-200';
        if (isCompleted) {
          dotColor = 'bg-green-500';
          lineColor = 'bg-green-300';
        } else if (isCurrent) {
          dotColor = 'bg-amber-500';
        }

        return (
          <div key={stage} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className={`w-4 h-4 rounded-full ${dotColor} shrink-0`} />
              {stage < 4 && <div className={`w-0.5 flex-1 min-h-8 ${lineColor}`} />}
            </div>
            <div className="pb-6 -mt-0.5">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">
                  {STAGE_NAMES[stage]}
                </span>
                {isCompleted && <span className="text-green-600 text-xs">Done</span>}
                {isCurrent && <span className="text-amber-600 text-xs">Current</span>}
                {isPending && <span className="text-gray-400 text-xs">Pending</span>}
              </div>
              {step && (
                <div className="mt-1 text-sm text-gray-600 space-y-0.5">
                  <p>{step.location}</p>
                  <p className="text-xs">{step.description}</p>
                  <p className="text-xs text-gray-400">
                    +{step.carbon_added_g}g CO2 | {new Date(step.timestamp).toLocaleDateString()}
                  </p>
                  <p className="text-xs font-mono text-gray-400 truncate max-w-xs">
                    Doc: {step.doc_hash}
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
