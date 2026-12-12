"use client";
// HeroGraphic.js
// A small drawing for the header: six model bars of different heights, the
// tallest one (the "winner") in full brand colour. It is what the app does,
// in one picture. The bars grow once when the page opens (see .hero-bar in
// globals.css); people who prefer reduced motion see them already grown.

const BAR_HEIGHTS = [0.52, 0.7, 0.6, 0.94, 0.78, 0.66];
const WINNER = 3;

export default function HeroGraphic() {
  const width = 240;
  const height = 150;
  const baseline = 132;
  const barWidth = 24;
  const gap = 14;
  const left = (width - (BAR_HEIGHTS.length * barWidth + (BAR_HEIGHTS.length - 1) * gap)) / 2;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label="Six models compared, one wins">
      <line x1="12" x2={width - 12} y1={baseline + 0.5} y2={baseline + 0.5} stroke="var(--color-accent)" strokeOpacity="0.35" />
      {BAR_HEIGHTS.map((share, index) => {
        const barHeight = share * 112;
        const x = left + index * (barWidth + gap);
        const isWinner = index === WINNER;
        return (
          <g key={index}>
            <rect
              className="hero-bar"
              style={{ animationDelay: `${index * 70}ms` }}
              x={x}
              y={baseline - barHeight}
              width={barWidth}
              height={barHeight}
              rx="5"
              fill="var(--color-accent)"
              fillOpacity={isWinner ? 1 : 0.28}
            />
            {isWinner && (
              <circle className="hero-dot" cx={x + barWidth / 2} cy={baseline - barHeight - 12} r="5" fill="var(--color-accent)" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
