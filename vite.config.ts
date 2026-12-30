import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Order links look like /o/<token>. When deployed, vercel.json sends them to order.html;
// this does the same while running pnpm dev.
function orderLinksInDev(): Plugin {
  return {
    name: "order-links-in-dev",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url && /^\/o\/[A-Za-z0-9]+\/?(\?.*)?$/.test(req.url)) req.url = "/order.html";
        next();
      });
    },
  };
}

// Link previews (WhatsApp, iMessage) need the image's full address. index.html and order.html say
// %SITE_URL%; this fills it in from VITE_SITE_URL, or the production address Vercel gives every build.
function siteUrlInHtml(): Plugin {
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const siteUrl = (process.env.VITE_SITE_URL || (vercelUrl ? `https://${vercelUrl}` : "")).replace(/\/$/, "");
  return {
    name: "site-url-in-html",
    transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", siteUrl),
  };
}

export default defineConfig({
  plugins: [
    // Must come before react(): it writes src/routeTree.gen.ts from the files in src/routes.
    // Skipped in tests: it watches src/routes and could overwrite a file being edited.
    !process.env.VITEST && tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    orderLinksInDev(),
    siteUrlInHtml(),
    // Makes the app installable and lets it open with no signal.
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      registerType: "prompt", // ask before switching version, see components/update-banner.tsx
      injectRegister: false,
      manifest: {
        id: "/",
        name: "Chalk",
        short_name: "Chalk",
        description: "Every order and its delivery date, so none is forgotten or late.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#5B2150",
        theme_color: "#5B2150",
        lang: "en",
        categories: ["business", "productivity"],
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      injectManifest: {
        globPatterns: ["index.html", "assets/*.{js,css,woff2}", "chalk-app-icon.svg", "icon-192.png"],
        globIgnores: ["assets/customer-order-*"], // the customer order page always needs a connection
      },
    }),
  ],
  build: {
    rolldownOptions: {
      // Two pages: the business's app, and the customer order page for order links.
      input: { main: "index.html", "customer-order": "order.html" },
    },
  },
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
