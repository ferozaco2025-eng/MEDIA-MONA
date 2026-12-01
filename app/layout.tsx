import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MEDIA MONA — Social Media Downloader",
  description: "Simpan konten publik Instagram dan TikTok dengan mudah.",
  metadataBase: new URL("https://example.com"),
  robots: { index: true, follow: true }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
