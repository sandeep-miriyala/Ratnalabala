/* /robots.txt — అన్ని పేజీలు search లో రావచ్చు; admin, నా పేజీ, API, పరీక్ష పేజీ రాకూడదు. */

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/naa-peji", "/api/", "/test-lab"] }],
    sitemap: "https://ratnalabala.vercel.app/sitemap.xml",
    host: "https://ratnalabala.vercel.app",
  };
}
