import type { Metadata } from "next";
import "./globals.css";
import { getCurrentDb } from "@/lib/contentServer";
import { themeStyleVars } from "@/lib/theme";
import { getCurrentTheme } from "@/lib/themeServer";

export async function generateMetadata(): Promise<Metadata> {
  const db = await getCurrentDb();
  return {
    title: db.settings.seoTitle,
    description: db.settings.seoDescription,
    openGraph: { title: db.settings.seoTitle, description: db.settings.seoDescription, images: [db.settings.ogImage], type: "website" },
    twitter: { card: "summary_large_image", title: db.settings.seoTitle, description: db.settings.seoDescription },
  };
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // v7: apply the admin-chosen theme as CSS variables on <body>.
  const theme = await getCurrentTheme();
  const fontHref = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(theme.font)}:wght@400;500;600;700&display=swap`;
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={fontHref} rel="stylesheet" />
      </head>
      <body
        data-mode={theme.mode}
        data-template={theme.template}
        style={themeStyleVars(theme) as React.CSSProperties}
      >
        {children}
      </body>
    </html>
  );
}
