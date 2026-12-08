import { AlertTriangle, CheckCircle2, OctagonAlert } from 'lucide-react';
import type { RiskLevel } from '../types';

interface RiskIndicatorProps {
  level: RiskLevel;
  suffix?: string;
}

export function RiskIndicator({ level, suffix = 'Risk' }: RiskIndicatorProps) {
  if (level === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
        <OctagonAlert className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
        <span>
          High {suffix}
        </span>
      </span>
    );
  }
  if (level === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
        <span>
          Medium {suffix}
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
      <span>
        Low {suffix}
      </span>
    </span>
  );
}
