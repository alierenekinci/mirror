import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Gizlilik garantisi: üretim derlemesinde sayfaya CSP <meta> etiketi gömülür.
 * connect-src 'none' → sayfa hiçbir sunucuya fetch/XHR/WebSocket isteği gönderemez.
 * Böylece sunucu başlığı ayarlanamayan GitHub Pages gibi yerlerde de koruma sürer.
 * (Geliştirme sunucusunda HMR WebSocket'i bozmamak için yalnızca build'de eklenir.)
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'none'",
  "worker-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
  "object-src 'none'",
].join("; ");

function cspMeta(): Plugin {
  return {
    name: "csp-meta",
    apply: "build",
    transformIndexHtml: () => [
      { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" },
    ],
  };
}

export default defineConfig({
  // Göreli yollar: hem mirror.alierenekinci.com'da hem de kullanici.github.io/repo/ altında çalışır.
  base: "./",
  plugins: [react(), tailwindcss(), cspMeta()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    // modulepreload polyfill fetch() kullanır; connect-src 'none' ile çakışmasın.
    modulePreload: { polyfill: false },
  },
  test: {
    environment: "jsdom",
  },
} as Parameters<typeof defineConfig>[0]);
