require('dotenv').config();
const cron = require('node-cron');
const { runScraper } = require('./src/scraper');

console.log('Instagram Scraper — iniciando...\n');

// ── Ejecución inmediata al arrancar la app ───────────────────────────────────
(async () => {
  console.log(`[app] ${new Date().toISOString()} — Ejecutando scraping inicial...`);
  try {
    await runScraper();
    console.log('[app] Scraping completado. El cron queda activo para las 2:00 AM.');
  } catch (err) {
    console.error('[app] Error durante el scraping:', err.message);
  }
})();

// ── Ejecución programada: 2:00 AM todos los días ────────────────────────────
cron.schedule('0 2 * * *', async () => {
  console.log(`\n[cron] ${new Date().toISOString()} — Iniciando scraping programado...`);
  try {
    await runScraper();
    console.log('[cron] Scraping completado exitosamente.');
  } catch (err) {
    console.error('[cron] Error durante el scraping:', err.message);
  }
}, {
  timezone: 'America/Guayaquil',
});
