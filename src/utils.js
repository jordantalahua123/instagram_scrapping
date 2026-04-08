/**
 * Espera un tiempo aleatorio entre min y max milisegundos.
 * Simula comportamiento humano para evitar detección anti-bot.
 */
function randomDelay(minSec = 5, maxSec = 15) {
  const ms = (Math.random() * (maxSec - minSec) + minSec) * 1000;
  console.log(`[utils] Esperando ${(ms / 1000).toFixed(1)}s...`);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Escribe texto en un selector con pausas entre caracteres.
 */
async function humanType(page, selector, text) {
  await page.focus(selector);
  for (const char of text) {
    await page.keyboard.type(char, { delay: Math.random() * 100 + 50 });
  }
}

/**
 * Retorna la fecha actual formateada como YYYY-MM-DD.
 */
function todayString() {
  return new Date().toISOString().split('T')[0];
}

module.exports = { randomDelay, humanType, todayString };
