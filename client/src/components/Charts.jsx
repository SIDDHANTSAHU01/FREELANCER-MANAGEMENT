import { useState } from "react";

export function AreaTrendChart({ data = [], valueKey = "gross", secondaryKey = null, label = "Amount", prefix = "$" }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data.length) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-400">
        No trend data available yet
      </div>
    );
  }

  const width = 620;
  const height = 220;
  const padX = 38;
  const padY = 24;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const maxVal = Math.max(
    10,
    ...data.map((d) => Math.max(Number(d[valueKey] || 0), secondaryKey ? Number(d[secondaryKey] || 0) : 0))
  );

  const getCoords = (key) =>
    data.map((d, i) => {
      const x = padX + (data.length === 1 ? chartW / 2 : (i / (data.length - 1)) * chartW);
      const val = Number(d[key] || 0);
      const y = padY + chartH - (val / maxVal) * chartH;
      return { x, y, val, item: d };
    });

  const primaryPoints = getCoords(valueKey);
  const secondaryPoints = secondaryKey ? getCoords(secondaryKey) : [];

  const linePath = primaryPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const areaPath = `${linePath} L${primaryPoints[primaryPoints.length - 1].x},${padY + chartH} L${primaryPoints[0].x},${padY + chartH} Z`;
  const secondaryLine = secondaryPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible">
        <defs>
          <linearGradient id="tbAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const y = padY + chartH - tick * chartH;
          const tickVal = Math.round(maxVal * tick);
          return (
            <g key={tick}>
              <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padX - 6} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px]">
                {prefix}
                {tickVal >= 1000 ? `${(tickVal / 1000).toFixed(1)}k` : tickVal}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#tbAreaGrad)" />
        <path d={linePath} fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinecap="round" />

        {secondaryKey && (
          <path d={secondaryLine} fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="4 3" />
        )}

        {primaryPoints.map((pt, idx) => (
          <g
            key={pt.item.month}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === idx ? 6 : 4}
              className="fill-indigo-600 stroke-white stroke-2 transition-all"
            />
            {secondaryPoints[idx] && (
              <circle
                cx={secondaryPoints[idx].x}
                cy={secondaryPoints[idx].y}
                r={3.5}
                className="fill-emerald-500 stroke-white stroke-2"
              />
            )}
            <text x={pt.x} y={height - 4} textAnchor="middle" className="fill-slate-500 text-[11px] font-medium">
              {pt.item.month}
            </text>
          </g>
        ))}
      </svg>

      {hoverIdx !== null && primaryPoints[hoverIdx] && (
        <div className="mt-2 flex flex-wrap items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <span className="font-semibold">{primaryPoints[hoverIdx].item.month}</span>
          <span>
            {label}: <strong className="text-indigo-700">{prefix}{primaryPoints[hoverIdx].val.toLocaleString()}</strong>
            {secondaryKey && (
              <span className="ml-3">
                Secondary: <strong className="text-emerald-700">{prefix}{secondaryPoints[hoverIdx].val.toLocaleString()}</strong>
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}

export function HorizontalBarList({ items = [], labelKey = "label", valueKey = "value", suffix = "" }) {
  const max = Math.max(1, ...items.map((i) => Number(i[valueKey] || 0)));
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const val = Number(item[valueKey] || 0);
        const pct = Math.round((val / max) * 100);
        return (
          <div key={item[labelKey]}>
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
              <span className="capitalize">{String(item[labelKey]).replace("_", " ")}</span>
              <span className="font-semibold text-slate-900">
                {val.toLocaleString()}
                {suffix}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
