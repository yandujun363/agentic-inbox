// Copyright (c) 2026 Cloudflare, Inc.
// Licensed under the Apache 2.0 license found in the LICENSE file or at:
//     https://opensource.org/licenses/Apache-2.0

import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

// For local development only, proxy /api to a locally running
// treehole-mailbox-backend and attach the read token if provided.
const readToken = process.env.TREEHOLE_READ_TOKEN;

export default defineConfig({
	plugins: [tailwindcss(), reactRouter(), tsconfigPaths()],
	server: {
		proxy: {
			"/api": {
				target: "http://127.0.0.1:8787",
				changeOrigin: true,
				...(readToken
					? { headers: { Authorization: `Bearer ${readToken}` } }
					: {}),
			},
		},
	},
});
