/*
  DISCOVERY CALLS, STILL (Traeco's Problem section; 2026-12-10). Replaces the
  animated dot funnel (ResearchFunnel), which Margaret found looked AI-made.
  Third version the same day. v1 two big numbers beside a list; v2 a sankey
  of filled bands, 430 tall ("make it skinnier vertically, it's also ugly").
  v3: one point of 50+ calls fanning into eleven hairlines, one per industry
  from her deck's discovery slide, the one we landed on in the study's colour
  and a little heavier. 250 tall. Lines, not bands, so nothing reads as a
  measured share: only the totals are hers.
*/
const INDUSTRIES = ["Semiconductors and hardware", "Aerospace and defense", "Entertainment", "AR and VR", "Product", "Architecture", "Branding", "Research", "Finance", "Data infrastructure", "Agentic AI"];

const W = 760, H = 250, N = INDUSTRIES.length;
const X0 = 150, X1 = 430, PAD = 12, STEP = (H - 2 * PAD) / (N - 1);

export default function ResearchList() {
  return (
    <div className="study-shot-on rounded-[8px] px-5 py-4 md:px-9 md:py-7">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`More than fifty discovery calls across eleven industries: ${INDUSTRIES.join(", ")}. We landed on agentic AI.`}>
        <text x={0} y={H / 2 + 4} className="fill-ink font-display" style={{ fontSize: 44, letterSpacing: "-0.03em" }}>50+</text>
        <text x={2} y={H / 2 + 26} className="fill-ink/60 font-body" style={{ fontSize: 13 }}>discovery calls</text>
        {INDUSTRIES.map((name, i) => {
          const y1 = PAD + i * STEP, y0 = H / 2 + (i - (N - 1) / 2) * 1.6, mid = (X0 + X1) / 2, last = i === N - 1;
          return (
            <g key={name}>
              <path d={`M${X0},${y0} C${mid},${y0} ${mid},${y1} ${X1},${y1}`} fill="none" strokeLinecap="round" style={last ? { stroke: "var(--study-blue)", strokeWidth: 2.5 } : { stroke: "currentColor", strokeOpacity: 0.22, strokeWidth: 1.25 }} className="text-ink" />
              <circle cx={X1} cy={y1} r={last ? 3.5 : 2} style={last ? { fill: "var(--study-blue)" } : undefined} className={last ? undefined : "fill-ink/35"} />
              <text x={X1 + 14} y={y1 + 4.5} className={`font-body ${last ? "fill-ink" : "fill-ink/50"}`} style={{ fontSize: 13, fontWeight: last ? 600 : 400 }}>{name}</text>
              {last && <text x={W} y={y1 + 4.5} textAnchor="end" className="font-body" style={{ fontSize: 12, fill: "var(--study-blue)" }}>where we landed</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
