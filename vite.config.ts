import { defineConfig } from "vite";
import { TanStackRouterVite } from '@tanstack/router-plugin/vite'
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { nitro } from 'nitro/vite';

export default defineConfig({
  plugins: [
    TanStackRouterVite(),
    tanstackStart({
      server: { entry: "./src/server.ts" }
    }),
    nitro({
      preset: "vercel"
    }),
    react(),
    tailwindcss(),
    tsconfigPaths(),
  ],
});
