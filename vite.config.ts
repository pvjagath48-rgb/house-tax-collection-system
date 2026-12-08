import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const modulePath = id.replace(/\\/g, '/');
          if (modulePath.includes('/node_modules/three/')) return 'three';
          if (modulePath.includes('/node_modules/gsap/')) return 'gsap';
          if (modulePath.includes('/node_modules/framer-motion/')) return 'motion';
        },
      },
    },
  },
});
