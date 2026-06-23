import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

import { traverseVitePlugin } from '@mhjuma/traverse/vite-plugin';

export default defineConfig({
    root: 'src',
    plugins: [
        react(),
        nodePolyfills({ overrides: { fs: null } }),
        traverseVitePlugin(),
    ],
    // Vite applies the main `plugins` to workers in dev, but NOT to the worker
    // bundle during build. Without re-applying them here, the kusto worker ships
    // without the Bridge.NET `global` shim + node polyfills and crashes at
    // runtime with `ReferenceError: global is not defined`, killing KQL
    // highlighting + autocomplete in production builds.
    worker: {
        plugins: () => [
            nodePolyfills({ overrides: { fs: null } }),
            traverseVitePlugin(),
        ],
    },
    // Tauri expects a fixed port during dev
    server: {
        port: 5175,
        strictPort: true,
        // Allow connections from other machines (for remote dev from Mac)
        host: '0.0.0.0',
    },
    // Tauri uses env vars to know when building for desktop
    envPrefix: ['VITE_', 'TAURI_'],
    build: {
        outDir: '../dist',
        // Tauri uses Chromium on Windows and WebKit on macOS/Linux
        target: process.env.TAURI_PLATFORM === 'windows' ? 'chrome105' : 'safari15',
        minify: !process.env.TAURI_DEBUG ? 'esbuild' : false,
        sourcemap: !!process.env.TAURI_DEBUG,
    },
});
