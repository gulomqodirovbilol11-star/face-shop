import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ShopProvider } from "@/components/providers/shop-provider";
import { VoiceProvider } from "@/components/providers/voice-provider";
import { VisionProvider } from "@/components/providers/vision-provider";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { GestureHud } from "@/components/vision/gesture-hud";
import { VoiceAssistant } from "@/components/vision/voice-assistant";
import { FaceEntryModal } from "@/components/vision/face-entry-modal";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FACE SHOP — Aqlli Texnika Do'koni",
  description:
    "Bento Neo-Tech online texnika va aksessuarlar do'koni. Yuz mavjudligini aniqlash, qo'l ishoralari bilan boshqarish va WebAuthn/Passkey autentifikatsiyasi.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#060d1a" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="uz"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen flex flex-col overflow-x-clip">
        <ThemeProvider>
          <ShopProvider>
            <VoiceProvider>
              <VisionProvider>
                <Header />
                <main className="flex-1 w-full min-w-0">{children}</main>
                <Footer />
                <VoiceAssistant />
                <GestureHud />
                <FaceEntryModal />
                <Toaster
                  position="bottom-left"
                  richColors
                  closeButton
                  toastOptions={{
                    style: {
                      borderRadius: "14px",
                      fontFamily: "var(--font-plus-jakarta), sans-serif",
                    },
                  }}
                />
              </VisionProvider>
            </VoiceProvider>
          </ShopProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
