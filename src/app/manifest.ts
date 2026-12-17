import type { MetadataRoute } from "next";

/** ホーム画面に追加するための設定。オフラインでの利用には対応しない。 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Reply Pocket",
    short_name: "Reply Pocket",
    description: "自分らしい定型文を、ワンタップでコピーできます。",
    lang: "ja",
    start_url: "/",
    display: "standalone",
    background_color: "#fff5f1",
    theme_color: "#fff5f1",
    icons: [192, 512].flatMap((size) =>
      (["any", "maskable"] as const).map((purpose) => ({
        src: `/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose,
      })),
    ),
  };
}
