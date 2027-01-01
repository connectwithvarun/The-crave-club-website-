import type { Metadata } from "next";
import { resolveSiteOrigin } from "./site-origin";

export const siteOrigin = resolveSiteOrigin(process.env.NETLIFY_PRIMARY_URL, process.env.NEXT_PUBLIC_SITE_URL);
export const isPreview = process.env.SITE_PREVIEW === "true";

export function publicMetadata(path: "/" | "/menu"): Metadata {
  const url = new URL(path, siteOrigin);
  return {
    alternates: { canonical: url },
    openGraph: {
      title: "THE CRAVE CLUB — Gurugram",
      description: "YOUR CRAVINGS. OUR OBSESSION. Big bites. Bold flavours. Zero boring food.",
      type: "website",
      locale: "en_IN",
      siteName: "THE CRAVE CLUB",
      url,
    },
  };
}
