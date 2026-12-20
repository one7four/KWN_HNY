import { defineConfig } from 'vite';
// relative base so the build works at https://<user>.github.io/<repo>/
export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 0 } });
