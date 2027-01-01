import { siteOrigin, isPreview } from "@/lib/seo";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  if (isPreview) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/menu"],
        disallow: ["/admin", "/admin/", "/api/admin"],
      },
    ],
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
