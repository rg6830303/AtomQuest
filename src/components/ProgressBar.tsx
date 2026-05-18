export function ProgressBar({
  value,
  max = 1,
  className = "",
}: {
  value: number;
  max?: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(1, value / max));
  const color =
    pct >= 0.85 ? "bg-emerald-500" : pct >= 0.6 ? "bg-brand-500" : pct >= 0.3 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-slate-100 ${className}`}>
      <div className={`h-full ${color} transition-all`} style={{ width: `${pct * 100}%` }} />
    </div>
  );
}
