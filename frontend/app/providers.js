"use client";
// providers.js
// Wraps the whole app in the Astryx theme (colours, fonts, spacing, dark mode)
// and tells Astryx links to use Next.js's <Link> for fast page changes.

import Link from "next/link";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

export function Providers({ children }) {
  return (
    <Theme theme={neutralTheme} mode="system">
      <LinkProvider component={Link}>{children}</LinkProvider>
    </Theme>
  );
}
