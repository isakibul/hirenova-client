import type { MetadataRoute } from "next";
import { requestServerBackend } from "@lib/serverApi";

export const dynamic = "force-dynamic";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://hirenova.isakibul.online"
).replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/jobs`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/features`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/help`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/status`, changeFrequency: "hourly", priority: 0.4 },
  ];

  try {
    const result = await requestServerBackend(
      "/jobs?limit=50&page=1&sort_by=createdAt&sort_type=dsc",
    );
    const jobs = result.ok && Array.isArray(result.body?.data) ? result.body.data : [];

    const jobEntries: MetadataRoute.Sitemap = jobs
      .filter((job) => job?.id || job?._id)
      .map((job) => ({
        url: `${SITE_URL}/jobs/${job.id ?? job._id}`,
        lastModified: job.updatedAt || job.createdAt ? new Date(job.updatedAt || job.createdAt) : undefined,
        changeFrequency: "daily",
        priority: 0.8,
      }));

    return [...staticPages, ...jobEntries];
  } catch {
    return staticPages;
  }
}
