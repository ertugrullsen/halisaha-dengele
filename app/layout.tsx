import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { PitchBackground } from "./pitch-background";

const geistSans = Geist({
  variable: "--font-geist-sans",
  // latin-ext: ş, ğ, ı, İ gibi Türkçe karakterler için.
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Halı Saha Dengele",
  description: "Halı saha maçları için puanlara göre dengeli takım kurma uygulaması.",
};

export const viewport: Viewport = {
  themeColor: "#047857",
};

// Sayfa çizilmeden önce çalışır, böylece açık temadan karanlığa "yanıp sönme" olmaz.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full bg-zinc-50 font-sans text-zinc-900">
        <PitchBackground />
        {children}
      </body>
    </html>
  );
}
