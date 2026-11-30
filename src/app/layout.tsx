import type { Metadata } from "next";
import { WebAnalytics } from "./editor/WebAnalytics";
import "./fonts.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "CV Builder",
  description: "Local-first resume editor with ATS-friendly browser PDF export"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <head>
        <meta name="referrer" content="no-referrer" />
      </head>
      <body>
        {children}
        <WebAnalytics siteId="3aa7cd34a2b448339a5fe43be1a59232" />
      </body>
    </html>
  );
}
