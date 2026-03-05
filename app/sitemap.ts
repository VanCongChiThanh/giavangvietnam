import type { MetadataRoute } from "next";
import { ref, get } from "firebase/database";
import { db } from "@/lib/firebase";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://giavangvietnam.vercel.app";

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
  ];

  // Fetch all slugs from database
  try {
    const slugsSnap = await get(ref(db, "slugs"));
    if (slugsSnap.exists()) {
      const slugs = slugsSnap.val() as Record<string, string>;
      const shopPages: MetadataRoute.Sitemap = Object.keys(slugs).map(
        (slug) => ({
          url: `${baseUrl}/${slug}`,
          lastModified: new Date(),
          changeFrequency: "hourly" as const,
          priority: 0.8,
        }),
      );
      return [...staticPages, ...shopPages];
    }
  } catch {
    // If database fetch fails, return static pages only
  }

  return staticPages;
}
