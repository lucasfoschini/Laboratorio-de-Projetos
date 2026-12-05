import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { AuthProvider } from "@/contexts/auth";
import { ThemeProvider } from "@/contexts/theme";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SpotlightTracker } from "@/components/motion/SpotlightTracker";

// Geist (UI e títulos) + Geist Mono (rótulos técnicos) + Instrument Serif itálico (acento editorial, uso raro).
const display = Geist({ subsets: ["latin"], variable: "--font-display" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
const serif = Instrument_Serif({ subsets: ["latin"], variable: "--font-serif", weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { template: "Lexa | %s", default: "Lexa" },
  description: "Plataforma que conecta pessoas em projetos de extensão universitária com impacto social real.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`dark ${display.variable} ${mono.variable} ${serif.variable}`} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-paper text-ink font-body antialiased">
        <ThemeProvider>
          <QueryProvider>
            <AuthProvider>
              <Navbar />
              <main id="conteudo" tabIndex={-1} className="flex-1 focus:outline-none">{children}</main>
              <Footer />
              <SpotlightTracker />
              {/* Avisos "sinal": cartão translúcido com fio de cor por tipo na lateral e ícone vivo. */}
              <Toaster
                position="top-right"
                offset="80px"
                mobileOffset={{ top: "72px", left: "12px", right: "12px" }}
                gap={10}
                closeButton
                icons={{
                  success: <CheckCircle2 size={18} aria-hidden="true" />,
                  error:   <AlertCircle size={18} aria-hidden="true" />,
                  warning: <AlertTriangle size={18} aria-hidden="true" />,
                  info:    <Info size={18} aria-hidden="true" />,
                  loading: <Loader2 size={18} aria-hidden="true" className="animate-spin" />,
                }}
                toastOptions={{
                  duration: 5000,
                  unstyled: true,
                  classNames: {
                    toast: "toast-lexa group relative flex items-start gap-3 w-full sm:w-[372px] pl-5 pr-11 py-3.5 rounded-lg border border-line bg-surface/90 backdrop-blur-xl text-ink shadow-card-lg overflow-hidden font-body",
                    icon: "toast-icon mt-px shrink-0 [&>svg]:block",
                    content: "flex-1 min-w-0",
                    title: "text-sm font-medium text-ink leading-snug",
                    description: "text-xs text-muted mt-1 leading-relaxed",
                    actionButton: "mt-2.5 h-8 px-3 rounded bg-signal text-on-signal text-xs font-medium hover:shadow-glow transition-shadow",
                    cancelButton: "mt-2.5 h-8 px-3 rounded bg-ink/[0.06] text-ink text-xs font-medium hover:bg-ink/10 transition-colors",
                    closeButton: "!absolute !left-auto !right-2.5 !top-3 !transform-none w-6 h-6 grid place-items-center rounded-full border-0 bg-transparent text-muted hover:text-ink hover:bg-ink/[0.06] transition-colors",
                    success: "toast-success",
                    error:   "toast-error",
                    warning: "toast-warning",
                    info:    "toast-info",
                    loading: "toast-loading",
                  },
                }}
              />
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
