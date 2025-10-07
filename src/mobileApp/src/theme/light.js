export const lightTheme = {
  colors: {
    // Osnovne boje - Moderna plava paleta
    primary: '#2563eb',      // Moderna plava
    primaryIcon: '#2563eb',
    secondary: '#475569',    // Slate siva
    accent: '#3b82f6',       // Svetlija plava za akcente
    
    // Pozadine - Čiste i moderne
    background: '#ffffff',   // Čista bela
    surface: '#f8fafc',      // Vrlo svetla siva
    card: '#ffffff',         // Bela za kartice
    
    // Tekst - Odličan kontrast
    text: '#0f172a',         // Vrlo tamna siva
    textSecondary: '#475569', // Srednja siva
    textTertiary: '#64748b',  // Svetlija siva
    onPrimary: '#ffffff',     // Bela na primarnoj
    onSecondary: '#ffffff',   // Bela na sekundarnoj
    onSurface: '#0f172a',     // Tamna na površini
    
    // Granice i linije - Suptilne
    border: '#e2e8f0',       // Svetla siva
    divider: '#f1f5f9',      // Vrlo svetla siva
    
    // Status boje 
    success: '#10b981',      
    warning: '#f59e0b',      
    error: '#ef4444',        
    info: '#3b82f6',         
    
    // Specijalne boje
    overlay: '#E5EFFE',  
    shadow: 'rgba(64, 100, 183, 0.08)', 
    
    // Gradient boje
    gradientStart: '#ffffff',
    gradientMiddle: '#CCE0FF',
    gradientEnd: '#97C0FF',
  },
  
  // Tipografija
  typography: {
    h1: {
      fontSize: 32,
      fontWeight: 'bold',
      color: '#0f172a',
    },
    h2: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#0f172a',
    },
    h3: {
      fontSize: 20,
      fontWeight: '600',
      color: '#0f172a',
    },
    body: {
      fontSize: 16,
      color: '#0f172a',
    },
    bodySmall: {
      fontSize: 14,
      color: '#475569',
    },
    caption: {
      fontSize: 12,
      color: '#64748b',
    },
  },
  
  // Spacing
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  
  // Border radius
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    round: 50,
  },
  
  shadows: {
    small: {
      shadowColor: 'rgba(15, 23, 42, 0.08)',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
      elevation: 1,
    },
    medium: {
      shadowColor: 'rgba(15, 23, 42, 0.12)',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 3,
    },
    large: {
      shadowColor: 'rgba(15, 23, 42, 0.16)',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 16,
      elevation: 6,
    },
  },
}; 