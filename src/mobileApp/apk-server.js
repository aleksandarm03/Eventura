const express = require('express');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');
const app = express();
const httpPort = 11023; // HTTP port
const httpsPort = 11024; // HTTPS port
const serverHost = 'softeng.pmf.kg.ac.rs'; // Vaš server hostname

// Middleware za CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  next();
});

// Serve static files
app.use(express.static(__dirname));

// Route za preuzimanje APK fajla
app.get('/download-apk', (req, res) => {
  const apkPath = path.join(__dirname, 'Eventura_Mobile.apk');
  
  // Proverite da li APK fajl postoji
  if (!fs.existsSync(apkPath)) {
    return res.status(404).json({ 
      error: 'APK fajl nije pronađen. Molimo prvo napravite build.' 
    });
  }
  
  // Postavite headers za preuzimanje
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', 'attachment; filename="Eventura_Mobile.apk"');
  res.setHeader('Content-Length', fs.statSync(apkPath).size);
  
  // Stream-ujte APK fajl
  const fileStream = fs.createReadStream(apkPath);
  fileStream.pipe(res);
});

// Route za proveru verzije APK-a
app.get('/apk-info', (req, res) => {
  const apkPath = path.join(__dirname, 'Eventura_Mobile.apk');
  
  if (!fs.existsSync(apkPath)) {
    return res.json({ 
      available: false, 
      message: 'APK fajl nije dostupan' 
    });
  }
  
  const stats = fs.statSync(apkPath);
  res.json({
    available: true,
    filename: 'Eventura_Mobile.apk',
    size: stats.size,
    sizeMB: (stats.size / (1024 * 1024)).toFixed(2),
    lastModified: stats.mtime,
    downloadUrl: '/download-apk'
  });
});

// Homepage sa linkom za preuzimanje
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Eventura Mobile - Preuzimanje APK</title>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { 
          font-family: Arial, sans-serif; 
          max-width: 600px; 
          margin: 50px auto; 
          padding: 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }
        .container { 
          background: rgba(255,255,255,0.1); 
          padding: 30px; 
          border-radius: 15px; 
          backdrop-filter: blur(10px);
        }
        .download-btn { 
          display: inline-block; 
          background: #4CAF50; 
          color: white; 
          padding: 15px 30px; 
          text-decoration: none; 
          border-radius: 25px; 
          font-size: 18px; 
          margin: 20px 0;
          transition: all 0.3s;
        }
        .download-btn:hover { 
          background: #45a049; 
          transform: translateY(-2px);
        }
        .info { 
          background: rgba(255,255,255,0.1); 
          padding: 20px; 
          border-radius: 10px; 
          margin: 20px 0;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>📱 Eventura Mobile</h1>
        <p>Preuzmite našu mobilnu aplikaciju za Android uređaje.</p>
        
        <div class="info">
          <h3>📋 Informacije o aplikaciji:</h3>
          <p><strong>Naziv:</strong> Eventura Mobile</p>
          <p><strong>Platforma:</strong> Android</p>
          <p><strong>Verzija:</strong> 1.0.0</p>
        </div>
        
        <a href="/download-apk" class="download-btn">⬇️ Preuzmi APK</a>
        
        <div class="info">
          <h3>📱 Instalacija:</h3>
          <ol>
            <li>Preuzmite APK fajl</li>
            <li>Omogućite instalaciju iz nepoznatih izvora u podešavanjima</li>
            <li>Otvorite preuzeti APK fajl</li>
            <li>Pratite instrukcije za instalaciju</li>
          </ol>
        </div>
        
        <div class="info">
          <h3>🔒 Bezbednost:</h3>
          <p>Ova aplikacija je potpuno bezbedna i ne sadrži malware. 
          Možete je sigurno instalirati na vaš Android uređaj.</p>
        </div>
      </div>
    </body>
    </html>
  `);
});

// SSL sertifikat konfiguracija
const sslOptions = {
  key: fs.readFileSync('./ssl/key.pem'),
  cert: fs.readFileSync('./ssl/cert.pem')
};

// Start HTTP server
const httpServer = http.createServer(app);
httpServer.listen(httpPort, '0.0.0.0', () => {
  console.log(`🚀 HTTP Server je pokrenut na portu ${httpPort}`);
  console.log(`📱 HTTP Preuzimanje APK-a: http://${serverHost}:${httpPort}/download-apk`);
  console.log(`🌐 HTTP Web stranica: http://${serverHost}:${httpPort}`);
  console.log(`📋 HTTP API info: http://${serverHost}:${httpPort}/apk-info`);
});

// Start HTTPS server
const httpsServer = https.createServer(sslOptions, app);
httpsServer.listen(httpsPort, '0.0.0.0', () => {
  console.log(`🔒 HTTPS Server je pokrenut na portu ${httpsPort}`);
  console.log(`📱 HTTPS Preuzimanje APK-a: https://${serverHost}:${httpsPort}/download-apk`);
  console.log(`🌐 HTTPS Web stranica: https://${serverHost}:${httpsPort}`);
  console.log(`📋 HTTPS API info: https://${serverHost}:${httpsPort}/apk-info`);
  console.log(`🔧 Lokalni pristup: https://localhost:${httpsPort}`);
});

console.log(`\n🎯 APK Server je pokrenut na oba protokola!`);
console.log(`📱 Koristite HTTPS za telefone: https://${serverHost}:${httpsPort}`);
console.log(`💻 Koristite HTTP za računare: http://${serverHost}:${httpPort}`);

module.exports = app;
