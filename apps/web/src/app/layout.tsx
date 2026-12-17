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
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <a href="#contenido" className="fixed left-4 top-3 z-[60] -translate-y-20 rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-transform focus:translate-y-0">
          Saltar al contenido
        </a>
        <header className="sticky top-0 z-50 border-b border-line bg-background/90 backdrop-blur-xl">
          <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-5 px-4 py-3 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-2.5 rounded-control font-semibold tracking-tight text-foreground">
              <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-control border border-accent/40 bg-accent/10 text-sm text-accent">R</span>
              <span>Radar <span className="font-normal text-secondary">demanda tech</span></span>
            </Link>
            <UserNav />
          </div>
        </header>
        <main id="contenido" className="mx-auto w-full max-w-7xl flex-1 scroll-mt-20 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</main>
        <footer className="border-t border-line bg-surface/50">
          <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
            <p className="max-w-4xl text-xs leading-5 text-muted">
              Ofertas de Get on Board, Himalayas, Remotive y Hacker News, siempre enlazadas a su fuente original.
              Cotizaciones por{" "}
              <a className="text-secondary underline decoration-line-strong underline-offset-2 hover:text-accent" href="https://www.exchangerate-api.com">
                ExchangeRate-API
              </a>
              . Clasificación con IA local (Ollama).
            </p>
          </div>
          <DonateFooter />
        </footer>
      </body>
    </html>
  );
}
