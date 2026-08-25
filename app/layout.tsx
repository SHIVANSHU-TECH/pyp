import type { Metadata } from "next";
import { Geist, Geist_Mono, Syne } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Providers } from "@/components/providers";
import { getProfile } from "@/lib/auth";
import { PRODUCT_NAME, PRODUCT_SUBHEADLINE, PRODUCT_TAGLINE } from "@/lib/constants";
import { absoluteUrl } from "@/lib/utils";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl()),
  title: {
    default: `${PRODUCT_NAME} — ${PRODUCT_TAGLINE}`,
    template: `%s · ${PRODUCT_NAME}`,
  },
  description: PRODUCT_SUBHEADLINE,
  openGraph: {
    title: PRODUCT_NAME,
    description: PRODUCT_SUBHEADLINE,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: PRODUCT_NAME,
    description: PRODUCT_SUBHEADLINE,
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  let email: string | null = null;
  let isAdmin = false;
  try {
    const profile = await getProfile();
    email = profile?.email ?? null;
    isAdmin = profile?.role === "admin";
  } catch {
    email = null;
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${syne.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers>
          <SiteHeader initialEmail={email} isAdmin={isAdmin} />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
