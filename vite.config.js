import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    watch: {
      ignored: [
        '**/.agent/**',
        '**/.git/**',
        '**/node_modules/**',
        '**/.system_generated/**',
        '**/.gemini/**'
      ],
      usePolling: true,
      interval: 1000
    }
  }
});
