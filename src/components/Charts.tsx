export interface Serie { name: string; color: string; values: number[]; line?: boolean; rightAxis?: boolean }

const W = 460;
const H = 200;
const LEFT = 46;
const RIGHT = 46;
const TOP = 10;
const BOTTOM = 24;
const short = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** Barres et courbes en SVG, avec un second axe à droite si une série le demande. */
export function Chart({ title, labels, series }: { title: string; labels: string[]; series: Serie[] }) {
  const range = (right: boolean) => {
    const values = series.filter((s) => !!s.rightAxis === right).flatMap((s) => s.values);
    return { min: Math.min(0, ...values), max: Math.max(1, ...values) };
  };
  const axes = [range(false), range(true)];
  const y = (v: number, right = false) => {
    const { min, max } = axes[right ? 1 : 0];
    return TOP + ((max - v) / (max - min)) * (H - TOP - BOTTOM);
  };
  const slot = (W - LEFT - RIGHT) / Math.max(1, labels.length);
  const bars = series.filter((s) => !s.line);
  const width = Math.min(14, (slot * 0.7) / Math.max(1, bars.length));
  const hasRight = series.some((s) => s.rightAxis);
  const description = series.map((s) => `${s.name} : ${s.values.map((v, i) => `${labels[i]} ${v}`).join(', ')}`).join('. ');

  return (
    <figure>
      <figcaption>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-2 flex flex-wrap gap-4 text-xs text-ink-soft">
          {series.map((s) => <span key={s.name} className="flex items-center gap-1.5"><span className="h-2 w-2" style={{ background: s.color }} />{s.name}</span>)}
        </p>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={description} className="mt-3 w-full text-[10px]">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const at = TOP + t * (H - TOP - BOTTOM);
          return (
            <g key={t}>
              <line x1={LEFT} x2={W - RIGHT} y1={at} y2={at} stroke="#e8e2d5" />
              <text x={LEFT - 6} y={at + 3} textAnchor="end" fill="#6b7691">{short(axes[0].max - t * (axes[0].max - axes[0].min))}</text>
              {hasRight && <text x={W - RIGHT + 6} y={at + 3} fill="#cc3426">{short(axes[1].max - t * (axes[1].max - axes[1].min))}</text>}
            </g>
          );
        })}
        {bars.map((s, b) => s.values.map((v, i) => (
          <rect key={`${s.name}-${i}`} x={LEFT + i * slot + (slot - width * bars.length) / 2 + b * width} width={width - 1}
            y={Math.min(y(v), y(0))} height={Math.abs(y(v) - y(0))} fill={s.color} />
        )))}
        {series.filter((s) => s.line).map((s) => (
          <g key={s.name}>
            <polyline fill="none" stroke={s.color} strokeWidth="2" points={s.values.map((v, i) => `${LEFT + i * slot + slot / 2},${y(v, s.rightAxis)}`).join(' ')} />
            {s.values.map((v, i) => <circle key={i} cx={LEFT + i * slot + slot / 2} cy={y(v, s.rightAxis)} r="3" fill={s.color} />)}
          </g>
        ))}
        {labels.map((l, i) => <text key={l} x={LEFT + i * slot + slot / 2} y={H - 6} textAnchor="middle" fill="#6b7691">{l}</text>)}
      </svg>
    </figure>
  );
}
