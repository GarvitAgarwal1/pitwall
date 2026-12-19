import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Group only the named packages. Pulling transitive dependencies into
        // the charts chunk also pulled React into it on non-chart routes.
        manualChunks(id) {
          if (id.includes('commonjsHelpers')) return 'vendor-helpers';
          if (!id.includes('/node_modules/')) return;
          const pkg = id.split('/node_modules/').pop().split('/')[0];
          if (['react', 'react-dom', 'scheduler'].includes(pkg)) return 'react-vendor';
          if (pkg === 'lucide-react') return 'icons-vendor';
          if (pkg === 'axios') return 'http-vendor';
          if (pkg === 'recharts') return 'charts-vendor';
        },
      },
    },
  },
  server: {
    port: 3000,
    host: true,
    proxy: {
      '/api': {
        target: loadEnv(mode, __dirname, 'PITWALL_').PITWALL_API_PROXY_TARGET
          || 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
}));
