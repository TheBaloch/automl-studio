// studioTheme.js
// The AutoML Studio brand theme. It EXTENDS Astryx's neutral theme and only
// changes colours, so every component keeps its shape and behaviour.
//
// Colour strategy:
//   - one brand hue, indigo-violet ("machine intelligence"), for actions,
//     selection, focus and the header band;
//   - cool, slightly blue-tinted neutrals so the page feels like one product;
//   - status colours (green / red / amber) stay as Astryx defines them.
// Every token is a [light, dark] pair; dark values are tuned separately,
// not just inverted. All text pairs meet WCAG AA contrast (4.5:1).
//
// After editing, rebuild the CSS:  npx astryx theme build themes/studio/studioTheme.js

import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const studioTheme = defineTheme({
  name: "studio",
  extends: neutralTheme,
  tokens: {
    // Brand: buttons, selected states, focus, links
    "--color-accent": ["#4f46e5", "#8f8cff"],
    "--color-on-accent": ["#ffffff", "#0d0c24"],
    "--color-accent-muted": ["#e4e3ff", "#2a2850"],
    "--color-text-accent": ["#4338ca", "#b4b2ff"],
    "--color-icon-accent": ["#4338ca", "#b4b2ff"],

    // Surfaces: a cool, faintly indigo page with clean white (or deep slate) cards
    "--color-background-body": ["#f4f5fa", "#0e1016"],
    "--color-background-muted": ["#eceef6", "#12141c"],
    "--color-background-card": ["#ffffff", "#161922"],
    "--color-background-surface": ["#ffffff", "#1c2030"],
    "--color-background-popover": ["#ffffff", "#1c2030"],
    "--color-border-emphasized": ["#d9dce8", "#2e3346"],

    // Secondary text and icons share the cool tint
    "--color-text-secondary": ["#4b5168", "#a7adc2"],
    "--color-icon-secondary": ["#5d6380", "#9aa0b6"],
  },
});
