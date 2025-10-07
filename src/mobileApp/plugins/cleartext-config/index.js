// plugins/cleartext-config/index.js
const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

function writeXml(projectRoot) {
  const xmlDir = path.join(projectRoot, 'android', 'app', 'src', 'main', 'res', 'xml');
  const xmlPath = path.join(xmlDir, 'network_security_config.xml');
  if (!fs.existsSync(xmlDir)) fs.mkdirSync(xmlDir, { recursive: true });

  // Ako već imaš network_security_config.xml u root-u projekta, pročitaj ga umesto defaulta:
  const rootXmlPath = path.join(projectRoot, 'network_security_config.xml');
  let content;
  if (fs.existsSync(rootXmlPath)) {
    content = fs.readFileSync(rootXmlPath, 'utf8');
  } else {
    // Default – dozvoli HTTP ka domeni servera
    content = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="true">softeng.pmf.kg.ac.rs</domain>
    <!-- Ako koristiš IP umesto domene, otkomentariši -->
    <!-- <domain>192.168.1.11</domain> -->
  </domain-config>
</network-security-config>`;
  }
  fs.writeFileSync(xmlPath, content);
}

const withXmlFile = (config) =>
  withDangerousMod(config, ['android', async (cfg) => { writeXml(cfg.modRequest.projectRoot); return cfg; }]);

const withManifestAttrs = (config) =>
  withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (!app) return cfg;
    app.$['android:usesCleartextTraffic'] = 'true';
    app.$['android:networkSecurityConfig'] = '@xml/network_security_config';
    return cfg;
  });

module.exports = function withCleartextConfig(config) {
  config = withXmlFile(config);
  config = withManifestAttrs(config);
  return config;
};
