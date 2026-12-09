import { initImageLoader } from './imageLoader.js';

// Utility funkcije za optimizaciju performansi

/**
 * Preload kritičnih resursa za brže učitavanje
 */
export const preloadCriticalResources = () => {
  // Preload kritičnih fontova
  const criticalFonts = [
    '/fonts/roboto-regular.woff2',
    '/fonts/roboto-medium.woff2'
  ];

  criticalFonts.forEach(font => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = font;
    link.as = 'font';
    link.type = 'font/woff2';
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  });

  // Inicijalizuj image loader i preload kritičnih slika
  const imageLoader = initImageLoader();
  if (imageLoader) {
    imageLoader.preloadCriticalImages([
      '/images/hero-banner.webp',
      '/images/logo.webp',
      '/images/profile-avatar.webp'
    ]);
  }
};

/**
 * Lazy load slike sa Intersection Observer
 */
export const lazyLoadImages = () => {
  const imageLoader = initImageLoader();
  if (imageLoader) {
    const images = document.querySelectorAll('img[data-src]');
    images.forEach(img => {
      imageLoader.registerImage(img);
    });
  }
};

/**
 * Debounce funkcija za API pozive
 */
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Throttle funkcija za API pozive
 */
export const throttle = (func, limit) => {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

/**
 * Optimizacija scroll performansi
 */
export const optimizeScroll = () => {
  let ticking = false;
  
  const updateScroll = () => {
    // Implementiraj scroll optimizacije ovde
    ticking = false;
  };
  
  const requestTick = () => {
    if (!ticking) {
      requestAnimationFrame(updateScroll);
      ticking = true;
    }
  };
  
  window.addEventListener('scroll', requestTick, { passive: true });
};

/**
 * Prefetch rute za brže navigacije
 */
export const prefetchRoutes = (routes) => {
  if (Array.isArray(routes)) {
    routes.forEach(route => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = route;
      document.head.appendChild(link);
    });
  }
};

/**
 * Optimizacija keširanja
 */
export const setupCaching = () => {
  // Service Worker registracija
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then(registration => {
          console.log('SW registered: ', registration);
        })
        .catch(registrationError => {
          console.log('SW registration failed: ', registrationError);
        });
    });
  }
};

/**
 * Merenje performansi
 */
export const measurePerformance = () => {
  // Core Web Vitals
  if ('PerformanceObserver' in window) {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.entryType === 'largest-contentful-paint') {
          console.log('LCP:', entry.startTime);
        }
        if (entry.entryType === 'first-input-delay') {
          console.log('FID:', entry.processingStart - entry.startTime);
        }
      }
    });
    
    observer.observe({ entryTypes: ['largest-contentful-paint', 'first-input-delay', 'layout-shift'] });
  }
};

/**
 * Optimizacija MIME tipova
 */
export const fixMimeTypes = () => {
  // Koristi imageLoader za optimizaciju slika
  const imageLoader = initImageLoader();
  if (imageLoader) {
    imageLoader.optimizePageImages();
  }
};

/**
 * Optimizacija CSS učitavanja
 */
export const optimizeCSSLoading = () => {
  // U produkciji ne koristimo /src putanje niti ručni preload CSS-a
  const isProd = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.PROD;
  if (isProd) {
    return;
  }

  // U dev okruženju je bezbedno preloada-ti raw CSS fajlove
  const criticalCSS = ['/src/App.css', '/src/index.css'];
  criticalCSS.forEach(css => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = css;
    link.as = 'style';
    document.head.appendChild(link);
  });
};

/**
 * Inicijalizacija svih optimizacija
 */
export const initPerformanceOptimizations = () => {
  try {
    console.log('Inicijalizacija performanse optimizacija...');
    
    preloadCriticalResources();
    lazyLoadImages();
    optimizeScroll();
    setupCaching();
    measurePerformance();
    fixMimeTypes();
    optimizeCSSLoading();
    
    console.log('Performanse optimizacije uspešno inicijalizovane');
  } catch (error) {
    console.error('Greška pri inicijalizaciji performanse optimizacija:', error);
  }
};
