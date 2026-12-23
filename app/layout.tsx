import type { Metadata } from "next";
import {
  Bodoni_Moda,
  Caveat_Brush,
  Inter,
  Orbitron,
  Unbounded,
} from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import MotionProvider from "@/components/MotionProvider";
import QuestifyIntro from "@/components/QuestifyIntro";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

// Didone editorial display — headings, titles, tracked small furniture.
const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
});

// Handwritten script accents — used sparingly, always in deep orange.
const caveat = Caveat_Brush({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-caveat",
  display: "swap",
});

// Closest free Google Font match for XION (sharp geometric futuristic wordmark)
const orbitron = Orbitron({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-orbitron",
});

// Closest free Google Font match for Druk Wide (wide heavy editorial display)
const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-unbounded",
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_TAGLINE,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      appearance={{
        theme: dark,
        variables: {
          colorPrimary: "#EA580C",
          colorPrimaryForeground: "#050505",
          colorBackground: "#0D0D0D",
          colorForeground: "#F5F5F0",
          colorMutedForeground: "#A3A3A3",
          colorInput: "#050505",
          colorInputForeground: "#F5F5F0",
          colorBorder: "rgba(245,245,240,0.14)",
          colorNeutral: "#EA580C",
          colorRing: "#EA580C",
          borderRadius: "0",
        },
        elements: {
          card: "bg-[#0D0D0D] border border-[rgba(245,245,240,0.14)] shadow-none rounded-none",
          headerTitle: "text-[#F5F5F0]",
          headerSubtitle: "text-[#A3A3A3]",
          socialButtonsBlockButton:
            "bg-[#050505] border border-[rgba(245,245,240,0.14)] text-[#F5F5F0] hover:bg-[#141414] rounded-none",
          socialButtonsBlockButtonText: "text-[#F5F5F0] font-medium",
          dividerLine: "bg-[rgba(245,245,240,0.14)]",
          dividerText: "text-[#A3A3A3]",
          formFieldLabel: "text-[#F5F5F0]",
          formFieldInput:
            "bg-[#050505] border border-[rgba(245,245,240,0.14)] text-[#F5F5F0] rounded-none focus:border-[#EA580C]",
          formButtonPrimary:
            "bg-[#EA580C] hover:bg-[#F97316] text-[#050505] font-medium shadow-none rounded-none",
          footerActionLink:
            "text-[#F5F5F0] underline decoration-[#EA580C] hover:text-[#A3A3A3]",
          identityPreviewText: "text-[#F5F5F0]",
          identityPreviewEditButton: "text-[#A3A3A3] hover:text-[#F5F5F0]",
        },
      }}
    >
      <html
        lang="en"
        className={`${inter.variable} ${bodoni.variable} ${caveat.variable} ${orbitron.variable} ${unbounded.variable} dark`}
      >
        <body className="min-h-screen bg-[#050505] font-sans text-[#F5F5F0] antialiased">
          <MotionProvider>
            <QuestifyIntro />
            {children}
          </MotionProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
