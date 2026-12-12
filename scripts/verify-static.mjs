import fs from 'fs';

const requiredFiles = [
  'public/index.html',
  'public/887chef999/index.html',
  'public/887med-link999/index.html',
  'public/css/styles.css',
  'public/js/pwa-early.js',
  'public/js/config.js',
  'public/js/timezones.js',
  'public/js/storefront.js',
  'public/js/chef.js',
  'public/js/med-link.js',
  'public/manifest.webmanifest',
  'public/sw.js',
  'public/_headers',
  'public/apple-touch-icon.png',
  'public/pwa-192x192.png',
  'public/pwa-512x512.png',
  'public/pwa-maskable-512x512.png',
];

for (const file of requiredFiles) {
  if (!fs.existsSync(file)) {
    throw new Error(`Missing required file: ${file}`);
  }
}

console.log('Pure HTML5/CSS3/Vanilla JS frontend verified (no build required)');
