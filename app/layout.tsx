import type { Metadata } from "next";
import "./globals.css";
import { getDb } from "@/lib/store";

export async function generateMetadata(): Promise<Metadata> {
  const db = getDb();
  return {
    title: db.settings.seoTitle,
    description: db.settings.seoDescription,
    openGraph: { title: db.settings.seoTitle, description: db.settings.seoDescription, images: [db.settings.ogImage], type: "website" },
    twitter: { card: "summary_large_image", title: db.settings.seoTitle, description: db.settings.seoDescription },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body>{children}</body>
    </html>
  );
}
