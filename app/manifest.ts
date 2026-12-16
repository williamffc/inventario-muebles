import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Inventario de Bienes - TVU UMSA",
    short_name: "Inventario TVU",
    description: "Control y consulta de activos fijos - Televisión Universitaria UMSA",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0B3B8C",
    icons: [
      {
        src: "/channels4_profile.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}