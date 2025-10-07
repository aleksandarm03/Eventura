// Optimizovani image loader za Eventura aplikaciju

/**
 * Optimizovano učitavanje slika sa pravilnim MIME tipovima
 */
export class OptimizedImageLoader {
  constructor() {
    this.imageCache = new Map();
    this.observer = null;
    this.initIntersectionObserver();
  }

  /**
   * Inicijalizacija Intersection Observer za lazy loading
   */
  initIntersectionObserver() {
    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              this.loadImage(entry.target);
              this.observer.unobserve(entry.target);
            }
          });
        },
        {
          rootMargin: '50px 0px',
          threshold: 0.01
        }
      );
    }
  }

  /**
   * Učitava sliku sa optimizacijom
   */
  loadImage(imgElement) {
    const src = imgElement.dataset.src;
    if (!src) return;

    // Proveri keš
    if (this.imageCache.has(src)) {
      imgElement.src = this.imageCache.get(src);
      imgElement.classList.remove('lazy');
      return;
    }

    // Kreiraj novu sliku za preload
    const tempImg = new Image();
    
    tempImg.onload = () => {
      imgElement.src = src;
      imgElement.classList.remove('lazy');
      this.imageCache.set(src, src);
    };

    tempImg.onerror = () => {
      // Fallback na default sliku
      imgElement.src = '/images/placeholder.jpg';
      imgElement.classList.remove('lazy');
    };

    tempImg.src = src;
  }

  /**
   * Registruje sliku za lazy loading
   */
  registerImage(imgElement) {
    if (this.observer) {
      this.observer.observe(imgElement);
    } else {
      // Fallback za stare browsere
      this.loadImage(imgElement);
    }
  }

  /**
   * Optimizuje sliku pre učitavanja
   */
  optimizeImage(src, options = {}) {
    const { width, height, quality = 80, format = 'webp' } = options;
    
    // Ako je slika već optimizovana, vrati original
    if (src.includes('optimized') || src.includes('webp')) {
      return src;
    }

    // Kreiraj optimizovanu URL
    const url = new URL(src, window.location.origin);
    
    if (width) url.searchParams.set('w', width);
    if (height) url.searchParams.set('h', height);
    if (quality) url.searchParams.set('q', quality);
    if (format) url.searchParams.set('f', format);
    
    return url.toString();
  }

  /**
   * Preload kritičnih slika
   */
  preloadCriticalImages(images) {
    if (!Array.isArray(images)) {
      console.warn('preloadCriticalImages: images mora biti array');
      return;
    }
    
    images.forEach(src => {
      if (src && typeof src === 'string') {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = src;
        document.head.appendChild(link);
      }
    });
  }

  /**
   * Kreira responsive image sa srcset
   */
  createResponsiveImage(src, alt, sizes = '100vw') {
    const img = document.createElement('img');
    img.alt = alt;
    img.sizes = sizes;
    
    // Kreiraj srcset za različite veličine
    const srcset = [
      `${src}?w=300 300w`,
      `${src}?w=600 600w`,
      `${src}?w=900 900w`,
      `${src}?w=1200 1200w`
    ].join(', ');
    
    img.srcset = srcset;
    img.src = src; // Fallback
    
    return img;
  }

  /**
   * Optimizuje postojeće slike na stranici
   */
  optimizePageImages() {
    if (!document || !document.querySelectorAll) {
      console.warn('optimizePageImages: DOM nije spreman');
      return;
    }
    
    const images = document.querySelectorAll('img');
    images.forEach(img => {
      // Ukloni ?import parametar koji može da izazove probleme
      if (img.src && img.src.includes('?import')) {
        img.src = img.src.replace('?import', '');
      }
      
      // Dodaj lazy loading za slike koje nisu u viewport-u
      if (!img.classList.contains('lazy')) {
        img.classList.add('lazy');
        img.dataset.src = img.src;
        img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; // Placeholder
        this.registerImage(img);
      }
    });
  }

  /**
   * Očisti keš
   */
  clearCache() {
    this.imageCache.clear();
  }
}

// Inicijalizacija globalnog image loader-a
let imageLoader = null;

// Sigurna inicijalizacija
const initImageLoader = () => {
  if (typeof window !== 'undefined' && !imageLoader) {
    try {
      imageLoader = new OptimizedImageLoader();
      
      // Preload kritičnih slika
      imageLoader.preloadCriticalImages([
        '/images/logo.webp',
        '/images/hero-banner.webp',
        '/images/profile-avatar.webp'
      ]);
      
      // Optimizuj postojeće slike
      imageLoader.optimizePageImages();
      
      console.log('ImageLoader inicijalizovan uspešno');
    } catch (error) {
      console.error('Greška pri inicijalizaciji ImageLoader-a:', error);
    }
  }
  return imageLoader;
};

// Export funkcija za inicijalizaciju
export { initImageLoader };

// Export instance (može biti null ako nije inicijalizovan)
export { imageLoader };

// Automatska inicijalizacija kada je DOM spreman
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initImageLoader);
  } else {
    // DOM je već spreman
    initImageLoader();
  }
}
