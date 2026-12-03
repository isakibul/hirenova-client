import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://hirenova.isakibul.online";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/jobs", "/about", "/features", "/help", "/status"],
        disallow: [
          "/api/",
          "/dashboard",
          "/manage-jobs",
          "/manage-users",
          "/manage-newsletter",
          "/candidates",
          "/operations",
          "/system-monitor",
          "/profile",
          "/settings",
          "/messages",
          "/notifications",
          "/applications",
          "/saved-jobs",
          "/my-jobs",
          "/confirm-email",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${SITE_URL.replace(/\/$/, "")}/sitemap.xml`,
  };
}
