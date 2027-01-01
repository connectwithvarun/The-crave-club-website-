import { isPreview, siteOrigin } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { Anton, DM_Sans } from "next/font/google";
import "./globals.css";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "THE CRAVE CLUB — Gurugram | Your Cravings. Our Obsession.",
    template: "%s | THE CRAVE CLUB",
  },
  description:
    "Affordable-premium fast-food café in Gurugram, Haryana. Crispy burgers, stone-baked pizzas, loaded fries, momos, thick shakes & coolers. Dine-in, takeaway and online delivery.",
  metadataBase: new URL(siteOrigin),
  icons: {
    icon: [
      { url: "/crave-cc.png", sizes: "32x32", type: "image/png" },
      { url: "/crave-cc.svg", sizes: "any", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  twitter: {
    card: "summary_large_image",
    title: "THE CRAVE CLUB — Gurugram",
    description: "YOUR CRAVINGS. OUR OBSESSION.",
  },
  robots: {
    index: !isPreview,
    follow: !isPreview,
  },
};

export const viewport: Viewport = {
  themeColor: "#D51519",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${anton.variable} ${dmSans.variable}`}>
      <body className="antialiased selection:bg-[#D51519] selection:text-[#FFF9E7]">
        {children}
      </body>
    </html>
  );
}
