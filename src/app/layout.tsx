import type { Metadata, Viewport } from "next";
import { Inter, Rajdhani } from "next/font/google";
import { Suspense } from "react";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { SocketProvider } from "@/lib/socket";
import { MaintenanceBanner } from "@/components/shell/maintenance-banner";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const display = Rajdhani({ variable: "--font-display", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: { default: "Super Admin Console · KickOff Arena", template: "%s · KickOff Arena Super Admin" },
  description: "Platform administration for KickOff Arena.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#08090a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {/* All app pages render client-side against the API, so the static shell is just this boot screen. */}
        <Suspense fallback={<BootScreen />}>
          <AuthProvider>
            <MaintenanceBanner />
            <SocketProvider>{children}</SocketProvider>
          </AuthProvider>
        </Suspense>
        <Toaster theme="dark" position="top-right" toastOptions={{ style: { background: "#151917", border: "1px solid #2e3633", color: "#f3f6f4" } }} />
      </body>
    </html>
  );
}

function BootScreen() {
  return (
    <div className="grid min-h-screen place-items-center" aria-busy="true" aria-label="Loading">
      <span className="size-8 animate-spin rounded-full border-2 border-line border-t-accent" />
    </div>
  );
}
