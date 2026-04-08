require('dotenv').config();
const { launchBrowser } = require('./browser');
const { login, collectProfilesFromHashtag, scrapeProfile } = require('./instagram');
const { exportToExcel } = require('./excel');
const { randomDelay } = require('./utils');

async function runScraper() {
  const username   = process.env.IG_USERNAME;
  const password   = process.env.IG_PASSWORD;
  const hashtag    = process.env.HASHTAG    || 'psicologia';
  const maxAccounts = parseInt(process.env.MAX_ACCOUNTS || '50', 10);
  const outputDir  = process.env.OUTPUT_DIR || './output';

  if (!username || !password) {
    throw new Error('Falta IG_USERNAME o IG_PASSWORD en el archivo .env');
  }

  console.log('═══════════════════════════════════════════');
  console.log('  Instagram Scraper — Psicología');
  console.log(`  Hashtag : #${hashtag}`);
  console.log(`  Máx. cuentas : ${maxAccounts}`);
  console.log('═══════════════════════════════════════════');

  const { browser, page } = await launchBrowser();

  try {
    // 1. Login
    await login(page, username, password);
    await randomDelay(5, 10);

    // 2. Recolectar URLs de perfiles desde el hashtag
    const profileUrls = await collectProfilesFromHashtag(page, hashtag, maxAccounts);
    console.log(`\n[scraper] ${profileUrls.length} perfiles únicos encontrados.`);

    if (profileUrls.length === 0) {
      console.warn('[scraper] No se encontraron perfiles. Revisa el hashtag o las credenciales.');
      return;
    }

    // 3. Extraer datos de cada perfil
    const profiles = [];
    for (let i = 0; i < profileUrls.length; i++) {
      console.log(`\n[scraper] Procesando ${i + 1}/${profileUrls.length}...`);
      const data = await scrapeProfile(page, profileUrls[i]);
      profiles.push(data);
      await randomDelay(5, 15); // delay anti-baneo entre perfiles
    }

    // 4. Exportar a Excel
    const filePath = await exportToExcel(profiles, outputDir);
    console.log(`\n[scraper] ✓ Proceso completado. Archivo: ${filePath}`);

    return filePath;
  } finally {
    await browser.close();
  }
}

// Ejecución directa (node src/scraper.js)
if (require.main === module) {
  runScraper().catch((err) => {
    console.error('[scraper] Error fatal:', err.message);
    process.exit(1);
  });
}

module.exports = { runScraper };
