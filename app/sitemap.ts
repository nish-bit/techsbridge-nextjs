import type { MetadataRoute } from "next";
import { positions } from "@/lib/careers/positions";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/about", "/services", "/work", "/pricing", "/faq", "/careers", "/contact"].map((path, index) => ({
    url: "https://techsbridge.in" + path,
    lastModified: new Date(),
    changeFrequency: index === 0 ? "weekly" as const : "monthly" as const,
    priority: index === 0 ? 1 : 0.7,
  }));
  const roles = positions.map((p) => ({
    url: `https://techsbridge.in/careers/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [...pages, ...roles];
}
