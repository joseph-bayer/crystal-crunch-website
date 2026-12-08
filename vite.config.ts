// The site: a static page for GitHub Pages. Each release's checklist data is in public/data/<release>/,
// written by crystal-crunch's utils/export_website_data.py, and copied into the build as is.

import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	base: "./",
	plugins: [react(), tailwindcss()],
	resolve: {
		alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
	},
	build: {
		outDir: "dist",
		emptyOutDir: true,
	},
	server: {
		port: 5189,
		strictPort: true,
	},
});
