import { DonateFooter } from "@/components/DonateFooter";
import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { UserNav } from "@/components/UserNav";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// SEO (RNF-10): título y descripción en cada página, renderizada en el servidor.
export const metadata: Metadata = {
  title: { default: "Radar de demanda tech", template: "%s · Radar de demanda tech" },
  description:
    "Qué piden hoy las ofertas de trabajo tech: el Perfil comodín, las tecnologías más pedidas y sus sueldos en USD, con datos reales.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-gray-200 bg-white">
          <nav aria-label="Principal" className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
            <Link href="/" className="font-semibold text-emerald-800">
              Radar de demanda tech
            </Link>
            <Link href="/" className="text-sm text-gray-700 hover:text-gray-900">
              Perfil comodín
            </Link>
            <Link href="/ranking" className="text-sm text-gray-700 hover:text-gray-900">
              Ranking
            </Link>
            <Link href="/roles" className="text-sm text-gray-700 hover:text-gray-900">
              Roles
            </Link>
            <Link href="/preguntar" className="text-sm text-gray-700 hover:text-gray-900">
              Preguntar
            </Link>
            <UserNav />
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-gray-200 bg-white">
          <p className="mx-auto max-w-5xl px-4 py-4 text-xs text-gray-600">
            Ofertas de Get on Board, Himalayas, Remotive y Hacker News, siempre enlazadas a su fuente original.
            Cotizaciones por{" "}
            <a className="underline" href="https://www.exchangerate-api.com">
              ExchangeRate-API
            </a>
            . Clasificación con IA local (Ollama).
          </p>
          <DonateFooter />
        </footer>
      </body>
    </html>
  );
}
