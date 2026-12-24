import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Moien Lëtzebuerg", short_name: "Moien", description: "Learn Luxembourgish for the Sproochentest and everyday life",
    start_url: "/", display: "standalone", background_color: "#fbf5ea", theme_color: "#0b4a47",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
