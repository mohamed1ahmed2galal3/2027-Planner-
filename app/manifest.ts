import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "2027 Planner", short_name: "2027", start_url: "/today", display: "standalone", background_color: "#101827", theme_color: "#101827",
    icons: [192, 512].flatMap(s => [{ src: `/logo-${s}.png`, sizes: `${s}x${s}`, type: "image/png" }, { src: `/logo-maskable-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose: "maskable" as const }]) };
}
