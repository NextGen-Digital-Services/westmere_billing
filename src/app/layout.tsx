import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Westmere Suite — Multi-Tenant GST Billing, CRM & Loyalty SaaS",
  description:
    "Editorial multi-tenant GST POS billing, Customer CRM, Loyalty Rewards, WhatsApp CRM, Inventory & Finance suite for Indian retail businesses.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F5F1E8] text-[#0F172A] font-sans">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#FFFFFF",
              border: "1px solid #E2DACB",
              color: "#0B1F3A",
            },
          }}
        />
      </body>
    </html>
  );
}
