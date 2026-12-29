import type { MetadataRoute } from "next";

import { getPublishedPosts } from "@/lib/blog-data";
import { siteUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/quiz", "/blog", "/iletisim", "/gizlilik"].map((p) => ({ url: `${siteUrl}${p}` }));
  const posts = (await getPublishedPosts()).map((p) => ({ url: `${siteUrl}/blog/${p.slug}` }));
  return [...pages, ...posts];
}
