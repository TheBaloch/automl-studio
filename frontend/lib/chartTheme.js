// lib/chartTheme.js
// Shared look for every Recharts chart, built from the theme's CSS variables so
// the charts follow the brand colour and switch correctly between light and dark.

export const AXIS_TICK = { fontSize: 11, fill: "var(--color-text-secondary)" };
export const AXIS_TICK_STRONG = { fontSize: 12, fill: "var(--color-text-primary)" };
export const GRID_STROKE = "var(--color-border-emphasized)";

export const BRAND = "var(--color-accent)";

// Tooltip box: same surface, border and text colours as the rest of the app.
export const TOOLTIP_PROPS = {
  contentStyle: {
    background: "var(--color-background-popover)",
    border: "1px solid var(--color-border-emphasized)",
    borderRadius: 8,
    color: "var(--color-text-primary)",
    boxShadow: "0 6px 20px var(--color-shadow)",
  },
  labelStyle: { color: "var(--color-text-primary)", fontWeight: 600 },
  itemStyle: { color: "var(--color-text-primary)" },
  cursor: { fill: "var(--color-overlay-hover)" },
};
