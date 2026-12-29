import type { MetadataRoute } from "next";

import { getPublishedPosts } from "@/lib/blog-data";
import { siteUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedPosts();
  const latest = posts[0]?.updatedAt;
  const pages: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/sss`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/quiz`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/blog`, lastModified: latest, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/iletisim`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${siteUrl}/gizlilik`, changeFrequency: "yearly", priority: 0.3 },
  ];
  const postUrls: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${siteUrl}/blog/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: "monthly",
    priority: 0.7,
  }));
  return [...pages, ...postUrls];
}
