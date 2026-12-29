import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], weight: ["500", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "ProofShift: work the job before you get it", template: "%s · ProofShift" },
  description:
    "Paste a real job ad, work an AI-simulated first week with a manager, tasks and reviews, and earn a verifiable proof-of-work page for employers.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {process.env.AI_MOCK === "1" && (
          <div className="bg-amber-400 px-4 py-1.5 text-center text-sm font-medium text-amber-950">
            Test mode: AI answers are samples, not real reviews.
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
