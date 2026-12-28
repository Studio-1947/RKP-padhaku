import type { Metadata, Viewport } from "next";
import { Mukta, Rozha_One, Tiro_Devanagari_Hindi } from "next/font/google";
import "./globals.css";

const display = Rozha_One({ weight: "400", subsets: ["devanagari", "latin"], variable: "--font-display" });
const reading = Tiro_Devanagari_Hindi({ weight: "400", subsets: ["devanagari", "latin"], variable: "--font-reading" });
const ui = Mukta({ weight: ["400", "600", "800"], subsets: ["devanagari", "latin"], variable: "--font-ui" });

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#d61f27" };

export const metadata: Metadata = {
  other: { google: "notranslate" },
  title: "Rajkamal Reader | पढ़िए, बढ़िए, जीतिए",
  description: "Hindi reading practice, rewards, and literary discovery by Rajkamal.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="hi" translate="no" className={`notranslate ${display.variable} ${reading.variable} ${ui.variable}`}>
      <body>{children}</body>
    </html>
  );
}
