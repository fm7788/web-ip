import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

const headers = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
};

export default defineConfig(({ mode }) => {
  // Evaluated by Vite at build time, not when a visitor opens the page.
  const buildTime = new Date().toISOString();

  const isProduction = mode === "production";

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "app-build-version",
        generateBundle() {
          this.emitFile({
            type: "asset",
            fileName: "app-version.json",
            source: JSON.stringify({ build: buildTime }),
          });
        },
      },
    ],
    optimizeDeps: {
      include: ["vaul", "@fingerprintjs/fingerprintjs"],
    },
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    define: {
      "import.meta.env.VITE_BUILD_TIME": JSON.stringify(buildTime),
    },
    build: {
      // Source maps are not needed in production and add ~9 MB to the build output.
      sourcemap: isProduction ? false : "inline",
      rollupOptions: {
        output: {
          // Vendor heavy libraries into separate chunks so they can be cached
          // independently and don't bloat the main application chunks.
          manualChunks(id) {
            if (id.includes("echarts")) return "vendor-echarts";
            if (id.includes("gsap")) return "vendor-gsap";
            if (id.includes("leaflet")) return "vendor-leaflet";
            if (id.includes("@fingerprintjs/fingerprintjs"))
              return "vendor-fingerprintjs";
            if (id.includes("zod")) return "vendor-zod";
            if (id.includes("@cloudflare/speedtest")) return "vendor-speedtest";
          },
        },
      },
    },
    server: {
      host: "127.0.0.1",
      port: 5137,
      hmr: { clientPort: 8787 },
      strictPort: true,
      open: false,
      headers,
      proxy: {
        "/api": {
          target: "http://127.0.0.1:8787",
          changeOrigin: false,
        },
      },
    },
    preview: { headers },
  };
});
