import type { MetadataRoute } from "next";

/** Public pages can be indexed; signed-in pages and the API cannot. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard", "/sim/", "/new"] } };
}
