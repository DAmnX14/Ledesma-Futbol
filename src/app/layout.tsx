import type { Metadata, Viewport } from "next";
import { Inter, Oswald } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import "./globals.css";
import { BottomNav, TopNav } from "@/components/nav";
import { HeaderUser } from "@/components/header-user";
import { Stars } from "@/components/ui";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const oswald = Oswald({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-oswald", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Ledesma Fútbol", template: "%s · Ledesma Fútbol" },
  description: "Equipos, partidos, torneos y canchas del fútbol amateur de Ledesma, Jujuy.",
  applicationName: "Ledesma Fútbol",
};

export const viewport: Viewport = { themeColor: "#121212", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={`${inter.variable} ${oswald.variable}`}>
      <body className="min-h-dvh pb-20 antialiased md:pb-0">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-dorado focus:px-3 focus:py-2 focus:text-negro">
          Saltar al contenido
        </a>
        <header className="sticky top-0 z-40 border-b border-dorado/50 bg-negro">
          <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
            <Link href="/" className="flex items-center gap-2" aria-label="Ledesma Fútbol, inicio">
              <Image src="/brand/logo-sm.png" alt="" width={44} height={44} priority className="h-11 w-11 object-contain" />
              <span className="titulo text-xl leading-none text-blanco">Ledesma<br /><span className="text-dorado">Fútbol</span></span>
            </Link>
            <div className="ml-6 flex-1"><Suspense><TopNav /></Suspense></div>
            <Suspense fallback={<div className="h-10 w-10" />}>
              <HeaderUser />
            </Suspense>
          </div>
        </header>
        <main id="contenido">{children}</main>
        <footer className="mt-8 border-t border-dorado/50 bg-negro px-4 py-8 text-center text-sm text-dorado-claro">
          <Stars className="mb-2" size={12} />
          <p className="titulo text-lg text-blanco">Ledesma Fútbol</p>
          <p>El fútbol amateur de Ledesma, Jujuy, en un solo lugar.</p>
        </footer>
        <Suspense><BottomNav /></Suspense>
      </body>
    </html>
  );
}
