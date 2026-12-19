import type { Metadata } from "next";
import "./globals.css";
import { ConfirmDialogProvider } from "@/components/ConfirmDialogProvider";
import { AppNoticeProvider } from "@/components/AppNoticeProvider";
import { AppThemeProvider } from "@/components/AppThemeProvider";
import MasterActingAsBanner from "@/components/MasterActingAsBanner";
import ArcadeLoader from "@/components/ArcadeLoader";
import Script from "next/script";

export const metadata: Metadata = {
  title: "CN Edu — Sistem Belajar Terpadu",
  description: "Materi, tugas, asesmen, dan nilai dalam satu ruang belajar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased font-sans" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <Script id="cnedu-theme-init" strategy="beforeInteractive">
          {`try {
            var savedTheme = localStorage.getItem("cnedu-theme");
            var isDark = savedTheme === "gelap" || (savedTheme !== "terang" && window.matchMedia("(prefers-color-scheme: dark)").matches);
            document.documentElement.dataset.theme = isDark ? "dark" : "light";
            document.documentElement.dataset.palette = "midnight-violet";
          } catch (error) {
            document.documentElement.dataset.theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
            document.documentElement.dataset.palette = "midnight-violet";
          }`}
        </Script>
        <Script id="cnedu-arcade-loader-init" strategy="beforeInteractive">
          {`(function () {
            var root = document.documentElement;
            root.dataset.arcadeLoader = "active";

            var connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            if (connection && (
              connection.saveData ||
              connection.effectiveType === "slow-2g" ||
              connection.effectiveType === "2g" ||
              connection.effectiveType === "3g"
            )) {
              root.dataset.arcadeConnection = "slow";
            }

            function finishLoading() {
              root.dataset.arcadeLoader = "complete";
              window.setTimeout(function () {
                if (root.dataset.arcadeLoader === "complete") {
                  root.removeAttribute("data-arcade-loader");
                  root.removeAttribute("data-arcade-connection");
                }
              }, 300);
            }

            if (document.readyState === "complete") finishLoading();
            else window.addEventListener("load", finishLoading, { once: true });
          })();`}
        </Script>
        <ArcadeLoader />
        <AppThemeProvider>
          <ConfirmDialogProvider>
            <AppNoticeProvider>
              {children}
              <MasterActingAsBanner />
            </AppNoticeProvider>
          </ConfirmDialogProvider>
        </AppThemeProvider>
        <footer className="cn-global-credit">
          <span>CN Edu <span aria-hidden="true">·</span> Sistem Belajar Terpadu</span>
          <span>Dibuat oleh <strong>@AhmadFakhriPPLG2</strong></span>
        </footer>
      </body>
    </html>
  );
}
