import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    '/api': {
        target: 'https://localhost:7176', // port koji koristi tvoj backend
        changeOrigin: true,
        secure: false
  }
}
});