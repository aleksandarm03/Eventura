export const darkTheme = {
  colors: {
    // Osnovne boje - Moderna tamna paleta
    primary: '#1C49FF',
    primaryIcon: '#3D65FF',
    // primaryIcon: '#9CEBFF',      // Svetlija plava za bolju vidljivost
    secondary: '#00234A',    // Svetlija siva
    accent: '#75B1FF',       // Svetlija plava za akcente
    
    // Pozadine - Elegantne tamne
    background: '#001DFF',   // Vrlo tamna siva
    surface: '#00234A',      // Tamna siva
    card: '#495C73',         // Srednja tamna siva
    
    // Tekst - Odličan kontrast na tamnoj pozadini
    text: '#f8fafc',         // Vrlo svetla siva
    textSecondary: '#cbd5e1', // Svetla siva
    textTertiary: '#94a3b8',  // Srednja siva
    onPrimary: '#ffffff',     // Bela na primarnoj
    onSecondary: '#ffffff',   // Bela na sekundarnoj
    onSurface: '#f8fafc',     // Svetla na površini
    
    // Granice i linije - Suptilne na tamnoj pozadini
    border: '#475569',       // Srednja siva
    divider: '#334155',      // Tamna siva
    
    // Status boje - Moderna paleta prilagođena tamnoj temi
    success: '#22c55e',      // Svetlija zelena
    warning: '#fbbf24',      // Svetlija narandžasta
    error: '#f87171',        // Svetlija crvena
    info: '#60a5fa',         // Svetlija plava
    
    // Specijalne boje
    overlay: 'rgba(15, 23, 42, 0.8)',  // Vrlo tamna siva sa prozirnošću
    shadow: 'rgba(0, 0, 0, 0.4)',      // Tamna senka
    
    // Gradient boje - Prate navbar i footer sa blagim razlikama
    gradientStart: '#07070C',    // Malo svetlije od navbara/footera
    gradientMiddle: '#0B2752',   // Malo svetlije od navbara/footera
    gradientEnd: '#0F4596',      // Malo svetlije od navbara/footera
  },
  
  // Tipografija
  typography: {
    h1: {
      fontSize: 32,
      fontWeight: 'bold',
      color: '#f8fafc',
    },
    h2: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#f8fafc',
    },
    h3: {
      fontSize: 20,
      fontWeight: '600',
      color: '#f8fafc',
    },
    body: {
      fontSize: 16,
      color: '#f8fafc',
    },
    bodySmall: {
      fontSize: 14,
      color: '#cbd5e1',
    },
    caption: {
      fontSize: 12,
      color: '#94a3b8',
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
  
  // Shadows - Intenzivniji na tamnoj pozadini
  shadows: {
    small: {
      shadowColor: 'rgba(0, 0, 0, 0.4)',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.4,
      shadowRadius: 4,
      elevation: 2,
    },
    medium: {
      shadowColor: 'rgba(0, 0, 0, 0.5)',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.5,
      shadowRadius: 8,
      elevation: 4,
    },
    large: {
      shadowColor: 'rgba(0, 0, 0, 0.6)',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.6,
      shadowRadius: 16,
      elevation: 8,
    },
  },
}; 