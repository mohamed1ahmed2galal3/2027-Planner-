import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "2027 Planner", short_name: "2027", start_url: "/today", display: "standalone", background_color: "#101827", theme_color: "#101827",
    icons: [192, 512].map(s => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png" })) };
}
