import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [{
    name: "social-preview-urls",
    apply: "build",
    transformIndexHtml(html) {
      // Crawlers need absolute URLs in the HTML before JavaScript starts.
      const env = loadEnv(mode, ".", ["VITE_SITE_URL", "URL"]);
      const site = env.VITE_SITE_URL || env.URL;
      if (!site) return html;
      const origin = new URL(site).origin;
      return html.replaceAll('content="/social.png"', 'content="' + origin + '/social.png"')
        .replace('content="/"', 'content="' + origin + '/"');
    },
  }],
  server: { host: "127.0.0.1" },
  build: {
    rollupOptions: {
      output: {
        manualChunks: { editor: ["@codemirror/view", "@codemirror/commands", "@codemirror/state"] },
      },
    },
  },
}));
