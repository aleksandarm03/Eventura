import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  
  // Optimizacija build-a
  build: {
    // Code splitting za bolje performanse
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunk za treće strane biblioteke
          vendor: ['react', 'react-dom'],
          // MUI chunk za Material-UI komponente
          mui: ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
          // Charts chunk za chart biblioteke
          charts: ['chart.js', 'react-chartjs-2'],
          // Maps chunk za map biblioteke
          maps: ['leaflet', 'react-leaflet', 'react-map-gl'],
          // Icons chunk za ikone
          icons: ['react-icons'],
          // Date chunk za date biblioteke
          date: ['date-fns', '@date-io/date-fns', 'react-datepicker'],
          // Router chunk
          router: ['react-router-dom']
        }
      }
    },
    
    // Optimizacija veličine
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Uklanja console.log u produkciji
        drop_debugger: true
      }
    },
    
    // Chunk size warnings
    chunkSizeWarningLimit: 1000,
    
    // Source maps samo u development-u
    sourcemap: false,
    
    // Assets inline limit - slike manje od 4KB se inline-uju
    assetsInlineLimit: 4096
  },
  
  // Optimizacija development server-a
  server: {
    port: 3000,
    host: '0.0.0.0',
    proxy: {
      '/api': process.env.VITE_BACKEND_URL || 'http://softeng.pmf.kg.ac.rs:11022'
    }
  },
  
  // Optimizacija preview server-a
  preview: {
    port: 4173,
    host: true
  },
  
  // Optimizacija resolucije
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@components': resolve(__dirname, 'src/Components'),
      '@pages': resolve(__dirname, 'src/pages'),
      '@services': resolve(__dirname, 'src/services'),
      '@utils': resolve(__dirname, 'src/utils'),
      '@assets': resolve(__dirname, 'src/assets')
    }
  },
  
  // Optimizacija CSS
  css: {
    devSourcemap: false,
    // Pravilno rukovanje CSS modulima
    modules: {
      localsConvention: 'camelCase'
    }
  },
  
  // Optimizacija assets-a
  assetsInclude: ['**/*.png', '**/*.jpg', '**/*.jpeg', '**/*.gif', '**/*.svg', '**/*.webp'],
  
  // Optimizacija dependencies
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      '@mui/material',
      '@mui/icons-material',
      'react-router-dom',
      'hoist-non-react-statics'
    ],
    exclude: ['@emotion/react', '@emotion/styled'], // Exclude jer se učitavaju kroz MUI
    esbuildOptions: {
      // Rešenje za CommonJS module probleme
      mainFields: ['module', 'main'],
      resolveExtensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json']
    }
  },
  
  // Rešenje za CommonJS module probleme
  define: {
    global: 'globalThis'
  },
  
  // Pravilno rukovanje slikama
  assetsInlineLimit: 4096
})
