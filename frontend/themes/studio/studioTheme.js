// studioTheme.js
// The AutoML Studio brand theme: "daytime glass". It EXTENDS Astryx's neutral
// theme and only changes colours and the card surface, so every component keeps
// its shape and behaviour.
//
// Look:
//   - bright azure-blue brand colour for actions, selection, focus and highlights;
//   - frosted white glass cards (slightly see-through + blur) floating over a
//     soft sky background (the sky itself is drawn in app/globals.css);
//   - status colours (green / red / amber) stay as Astryx defines them.
// The app runs in light mode (see app/providers.js); dark values are kept so the
// theme still works if dark mode is switched back on.
// All text colours meet WCAG AA contrast (4.5:1) on white.
//
// After editing, rebuild the CSS:  npx astryx theme build themes/studio/studioTheme.js

import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const studioTheme = defineTheme({
  name: "studio",
  extends: neutralTheme,
  tokens: {
    // Brand: bright azure (white text on it = 5.2:1)
    "--color-accent": ["#2563eb", "#7cb4ff"],
    "--color-on-accent": ["#ffffff", "#0a1630"],
    "--color-text-accent": ["#1d4ed8", "#a9cdff"],
    "--color-icon-accent": ["#1d4ed8", "#a9cdff"],
    // Pale sky tint, slightly see-through so the background glows through it
    "--color-accent-muted": ["#dbeafecc", "#1c2c4acc"],

    // Surfaces: frosted glass cards; menus and inputs stay solid for readability
    "--color-background-body": ["#f3f8ff", "#0d1420"],
    "--color-background-card": ["#ffffffb8", "#16203299"],
    "--color-background-muted": ["#f1f6ffcc", "#111a29cc"],
    "--color-background-surface": ["#ffffff", "#1a2436"],
    "--color-background-popover": ["#ffffff", "#1a2436"],
    "--color-border-emphasized": ["#d6e2f3", "#2b3a55"],

    // Text: crisp slate
    "--color-text-secondary": ["#475569", "#a8b6cc"],
    "--color-icon-secondary": ["#5b6b82", "#9aaac0"],
  },
  components: {
    // The glass: see-through white, blurred background, a bright hairline edge
    // like light catching glass, and a soft blue-tinted shadow underneath.
    card: {
      base: {
        backdropFilter: "blur(18px) saturate(160%)",
        border: "1px solid rgba(255, 255, 255, 0.75)",
        boxShadow: "0 10px 30px -12px rgba(37, 99, 235, 0.18), 0 2px 6px rgba(15, 23, 42, 0.04)",
      },
    },
  },
});
