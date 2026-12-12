"use client";
// providers.js
// Wraps the whole app in the AutoML Studio theme (brand colours, fonts, spacing,
// light/dark mode following the computer's setting) and tells Astryx links to
// use Next.js's <Link>. The theme lives in themes/studio/.

import Link from "next/link";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { studioTheme } from "@/themes/studio/studio";

export function Providers({ children }) {
  return (
    <Theme theme={studioTheme} mode="system">
      <LinkProvider component={Link}>{children}</LinkProvider>
    </Theme>
  );
}
