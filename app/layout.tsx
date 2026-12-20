import type { Metadata } from "next";
import { Inter, Orbitron, Unbounded } from "next/font/google";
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
          colorPrimary: "#5C111B",
          colorPrimaryForeground: "#F4F4F5",
          colorBackground: "#161616",
          colorForeground: "#F4F4F5",
          colorMutedForeground: "#A1A1AA",
          colorInput: "#0D0D0D",
          colorInputForeground: "#F4F4F5",
          colorBorder: "#2A2A2A",
          colorNeutral: "#8F2432",
          colorRing: "#8F2432",
          borderRadius: "0.5rem",
        },
        elements: {
          card: "bg-[#161616] border border-[#2A2A2A] shadow-none",
          headerTitle: "text-[#F4F4F5]",
          headerSubtitle: "text-[#A1A1AA]",
          socialButtonsBlockButton:
            "bg-[#0D0D0D] border border-[#2A2A2A] text-[#F4F4F5] hover:bg-[#1E1E1E]",
          socialButtonsBlockButtonText: "text-[#F4F4F5] font-medium",
          dividerLine: "bg-[#2A2A2A]",
          dividerText: "text-[#A1A1AA]",
          formFieldLabel: "text-[#F4F4F5]",
          formFieldInput:
            "bg-[#0D0D0D] border border-[#2A2A2A] text-[#F4F4F5] focus:border-[#8F2432]",
          formButtonPrimary:
            "bg-[#5C111B] hover:bg-[#7A1C28] text-[#F4F4F5] font-medium shadow-none",
          footerActionLink: "text-[#F4F4F5] underline decoration-[#8F2432] hover:text-[#A1A1AA]",
          identityPreviewText: "text-[#F4F4F5]",
          identityPreviewEditButton: "text-[#A1A1AA] hover:text-[#F4F4F5]",
        },
      }}
    >
      <html
        lang="en"
        className={`${inter.variable} ${orbitron.variable} ${unbounded.variable} dark`}
      >
        <body className="min-h-screen bg-[#0D0D0D] font-sans text-[#F4F4F5] antialiased">
          <MotionProvider>
            <QuestifyIntro />
            {children}
          </MotionProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
