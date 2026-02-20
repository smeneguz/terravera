interface Props {
  step1: boolean;
  step2: boolean;
  step3: boolean;
  step4: boolean;
  step5: boolean;
  conflictFree: boolean;
}

const OECD_LABELS = [
  'Risk management systems',
  'Risk identification & assessment',
  'Risk mitigation strategy',
  'Independent third-party audit',
  'Annual reporting',
];

export function ComplianceBadge({ step1, step2, step3, step4, step5, conflictFree }: Props) {
  const steps = [step1, step2, step3, step4, step5];
  const fullyCompliant = steps.every(Boolean) && conflictFree;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="font-semibold text-sm">OECD Due Diligence</h3>
        {fullyCompliant && (
          <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full font-medium">
            Fully Compliant
          </span>
        )}
      </div>
      <div className="space-y-1">
        {steps.map((passed, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className={passed ? 'text-green-500' : 'text-gray-300'}>
              {passed ? '\u2713' : '\u2717'}
            </span>
            <span className={passed ? 'text-gray-700' : 'text-gray-400'}>
              Step {i + 1}: {OECD_LABELS[i]}
            </span>
          </div>
        ))}
        <div className="flex items-center gap-2 text-sm mt-1 pt-1 border-t">
          <span className={conflictFree ? 'text-green-500' : 'text-red-500'}>
            {conflictFree ? '\u2713' : '\u2717'}
          </span>
          <span className={conflictFree ? 'text-gray-700' : 'text-red-600'}>
            Conflict-free certified
          </span>
        </div>
      </div>
    </div>
  );
}
