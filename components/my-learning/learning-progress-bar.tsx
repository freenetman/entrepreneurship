import { toPersianNumber } from '@/lib/reading-units';

export function LearningProgressBar({ completed, total, label, unit, started = 0 }: {
  completed: number;
  total: number;
  label: string;
  unit: string;
  started?: number;
}) {
  const percent = total ? completed / total * 100 : 0;
  const startedPercent = total ? started / total * 100 : 0;
  return (
    <div className="learning-progress-track" role="progressbar" aria-label={label}
      aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={completed}
      aria-valuetext={`${toPersianNumber(completed)} از ${toPersianNumber(total)} ${unit}`}>
      <span className="learning-progress-fill" style={{ width: `${percent}%` }} />
      {started > 0 && <span className="learning-progress-started" style={{ width: `${startedPercent}%` }} />}
    </div>
  );
}
