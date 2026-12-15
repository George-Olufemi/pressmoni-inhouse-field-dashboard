import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next"

// queryclient
import ReactQueryClientProvider from "@/provider/ReactQueryClientProvider";

// components
import { Toaster } from "@/components/ui/toast";
import DisableInspect from "@/components/shared/DisableInspect";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PressMoni Inhouse Field Officer Dashboard",
  description:
    "PressMoni Inhouse Field Officer Dashboard. Manage your workforce operations with ease. Attendance, people and workplace operations — brought together in PressMoni Operations Portal.",
  icons: {
    icon: [
      { url: "/pressmoni.png", type: "image/png", sizes: "64x64" },
    ],
    shortcut: "/pressmoni.png",
    apple: [
      { url: "/pressmoni.png", type: "image/png", sizes: "180x180" },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-sans",
        inter.variable,
      )}
    >
      <body className="min-h-full flex flex-col">
        <ReactQueryClientProvider>
          <Toaster />
          <DisableInspect />
          {children}
        </ReactQueryClientProvider>
      </body>
    </html>
  );
}
