// layout.js
// The page shell shared by every page: loads the global styles and the theme.

import "./globals.css";
import { Providers } from "./providers";

export const metadata = {
  title: "AutoML Studio",
  description: "Upload a CSV, pick what to predict, and get trained models with a plain-English explanation. No code needed.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-body text-primary">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
