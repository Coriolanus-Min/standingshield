import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import { CartProvider } from "@/context/CartContext";
import CartDrawer from "@/components/CartDrawer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://standing-shield.vercel.app"),
  title: {
    default: "Standing Shield - Premium Insulated Drinkware",
    template: "%s | Standing Shield",
  },
  description:
    "Standing Shield: Hardcore insulation meets urban aesthetics. Custom-branded stainless steel drinkware — screen-printed logos from 100 units, laser engraving from 500 units. Wholesale B2B.",
  openGraph: {
    title: "Standing Shield - Premium Insulated Drinkware",
    description:
      "Hardcore insulation meets urban aesthetics. Premium tumblers built for the wild, sleek enough for the city.",
    type: "website",
    siteName: "Standing Shield",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Standing Shield",
    description: "Custom-branded insulated drinkware — logo printing from 100 units, laser engraving from 500.",
  },
  keywords: [
    "insulated tumbler",
    "stainless steel drinkware",
    "custom logo drinkware wholesale",
    "wholesale tumblers",
    "vacuum insulated bottle",
    "316L stainless steel",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${playfair.variable}`}
    >
      <body className="antialiased relative overflow-x-clip overscroll-x-none">
        <CartProvider>
          {children}
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
