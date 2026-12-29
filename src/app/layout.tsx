import type { Metadata } from "next";
import { AuthLanding } from "@/components/auth-landing";
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const body = Instrument_Sans({ variable: "--font-body", subsets: ["latin"] });
const code = JetBrains_Mono({ variable: "--font-code", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], weight: ["500", "700", "800"] });

/** Runs before the page paints, so the saved or device theme shows without a flash. */
const themeScript = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "https://preview-egyd--proofshift.amplify.app"),
  openGraph: { siteName: "ProofShift", type: "website" },
  twitter: { card: "summary_large_image" },
  title: { default: "ProofShift: work the job before you get it", template: "%s · ProofShift" },
  description:
    "Paste a real job ad, work an AI-simulated first week with a manager, tasks and reviews, earn a verifiable proof-of-work page for employers and a ready-to-copy CV entry.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${code.variable} ${display.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        {process.env.AI_MOCK === "1" && (
          <div className="bg-amber-400 px-4 py-1.5 text-center text-sm font-medium text-amber-950">
            Test mode: AI answers are samples, not real reviews.
          </div>
        )}
        <AuthLanding />
        {children}
      </body>
    </html>
  );
}
