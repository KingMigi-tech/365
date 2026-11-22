export function ProgressRing({
  value,
  max = 365,
  size = 88,
  label,
}: {
  value: number;
  max?: number;
  size?: number;
  label?: string;
}) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max === 0 ? 0 : Math.min(1, value / max);
  const offset = c * (1 - pct);
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="color-mix(in oklab, var(--ink) 12%, transparent)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--lime)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-[family-name:var(--font-fraunces)] text-lg leading-none text-[var(--ink)]">
            {value}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-soft)]">
            {label ?? `/ ${max}`}
          </p>
        </div>
      </div>
    </div>
  );
}
