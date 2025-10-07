#!/bin/bash

# ========================================
# EVENTURA - AŽURIRANJE KONFIGURACIJE
# ========================================

echo "🔧 Ažuriranje IP adresa u svim konfiguracijama..."

# Učitavanje konfiguracija
BACKEND_CONFIG="config.backend.json"
FRONTEND_CONFIG="config.frontend.json"
MOBILE_CONFIG="config.mobile.json"

# Provera da li postoje konfiguracijski fajlovi
if [ ! -f "$BACKEND_CONFIG" ] || [ ! -f "$FRONTEND_CONFIG" ] || [ ! -f "$MOBILE_CONFIG" ]; then
    echo "❌ Nisu pronađeni svi konfiguracijski fajlovi!"
    exit 1
fi

# Čitanje konfiguracija
API_URL=$(node -p "JSON.parse(require('fs').readFileSync('$BACKEND_CONFIG', 'utf8')).urls.api")
FRONTEND_URL=$(node -p "JSON.parse(require('fs').readFileSync('$BACKEND_CONFIG', 'utf8')).urls.frontend")
MOBILE_API_URL=$(node -p "JSON.parse(require('fs').readFileSync('$MOBILE_CONFIG', 'utf8')).urls.api")

echo "📡 Backend API: $API_URL"
echo "🖥️  Frontend: $FRONTEND_URL"
echo "📱 Mobile API: $MOBILE_API_URL"

# Ažuriranje backend appsettings.json
echo "🔄 Ažuriranje backend appsettings..."
if [ -f "src/backend/appsettings.json" ]; then
    node -e "
        const fs = require('fs');
        const config = JSON.parse(fs.readFileSync('$BACKEND_CONFIG', 'utf8'));
        const appsettings = JSON.parse(fs.readFileSync('src/backend/appsettings.json', 'utf8'));
        appsettings.AppSettings.BaseUrl = config.urls.frontend;
        appsettings.AppSettings.BaseUrlFrontend = config.urls.frontend;
        fs.writeFileSync('src/backend/appsettings.json', JSON.stringify(appsettings, null, 2));
    "
    echo "✅ Backend appsettings.json ažurirano"
fi

# Ažuriranje backend appsettings.Development.json
if [ -f "src/backend/appsettings.Development.json" ]; then
    node -e "
        const fs = require('fs');
        const config = JSON.parse(fs.readFileSync('$BACKEND_CONFIG', 'utf8'));
        const appsettings = JSON.parse(fs.readFileSync('src/backend/appsettings.Development.json', 'utf8'));
        appsettings.AppSettings.BaseUrl = config.urls.frontend;
        fs.writeFileSync('src/backend/appsettings.Development.json', JSON.stringify(appsettings, null, 2));
    "
    echo "✅ Backend appsettings.Development.json ažurirano"
fi

# Ažuriranje frontend vite.config.js
echo "🔄 Ažuriranje frontend konfiguracije..."
if [ -f "src/frontend/webApplicationEventura/vite.config.js" ]; then
    node -e "
        const fs = require('fs');
        const config = JSON.parse(fs.readFileSync('$FRONTEND_CONFIG', 'utf8'));
        let viteConfig = fs.readFileSync('src/frontend/webApplicationEventura/vite.config.js', 'utf8');
        
        // Zamena proxy URL-a
        const proxyRegex = /proxy:\\s*{[\\s\\S]*?\\/api':\\s*'[^']+'/;
        viteConfig = viteConfig.replace(proxyRegex, \"proxy: {\\n      '/api': '\" + config.urls.api + \"'\");
        
        fs.writeFileSync('src/frontend/webApplicationEventura/vite.config.js', viteConfig);
    "
    echo "✅ Frontend vite.config.js ažuriran"
fi

# Ažuriranje mobile app konfiguracija
echo "🔄 Ažuriranje mobile konfiguracije..."

# Ažuriranje config.json
if [ -f "src/mobileApp/config.json" ]; then
    node -e "
        const fs = require('fs');
        const mobileConfig = JSON.parse(fs.readFileSync('$MOBILE_CONFIG', 'utf8'));
        const config = {
            API_URL: mobileConfig.urls.api,
            ENVIRONMENT: 'development'
        };
        fs.writeFileSync('src/mobileApp/config.json', JSON.stringify(config, null, 2));
    "
    echo "✅ Mobile config.json ažuriran"
fi

# Ažuriranje app.json
if [ -f "src/mobileApp/app.json" ]; then
    node -e "
        const fs = require('fs');
        const mobileConfig = JSON.parse(fs.readFileSync('$MOBILE_CONFIG', 'utf8'));
        const appConfig = JSON.parse(fs.readFileSync('src/mobileApp/app.json', 'utf8'));
        appConfig.expo.extra.apiUrl = mobileConfig.urls.api;
        fs.writeFileSync('src/mobileApp/app.json', JSON.stringify(appConfig, null, 2));
    "
    echo "✅ Mobile app.json ažuriran"
fi

# Ažuriranje setup.js
if [ -f "src/mobileApp/setup.js" ]; then
    node -e "
        const fs = require('fs');
        const mobileConfig = JSON.parse(fs.readFileSync('$MOBILE_CONFIG', 'utf8'));
        const setupContent = \`// ========================================
// API CONFIGURATION
// ========================================
// Ova konfiguracija se automatski ažurira iz config.mobile.json
// Ne menjaj direktno ovde, već u config.mobile.json u root-u projekta

export const API_CONFIG = {
  BASE_URL: \"\${mobileConfig.urls.api}\"
};

// ========================================
// ALTERNATIVNI URL-OVI ZA RAZLIČITE PLATFORME:
// ========================================
// Android emulator: \"\${mobileConfig.mobile.androidEmulator}\"
// iOS simulator: \"\${mobileConfig.mobile.iosSimulator}\"
// ========================================\`;
        fs.writeFileSync('src/mobileApp/setup.js', setupContent);
    "
    echo "✅ Mobile setup.js ažuriran"
fi

echo ""
echo "🎉 Sve konfiguracije su uspešno ažurirane!"
echo ""
echo "📋 Sledeći fajlovi su ažurirani:"
echo "   - src/backend/appsettings.json"
echo "   - src/backend/appsettings.Development.json"
echo "   - src/frontend/webApplicationEventura/vite.config.js"
echo "   - src/mobileApp/config.json"
echo "   - src/mobileApp/app.json"
echo "   - src/mobileApp/setup.js"
echo ""
echo "PROMENITI RUCNO FAJL /frontend/webApplicationEventura/src/config.js"
