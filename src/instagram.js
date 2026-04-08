const { randomDelay, humanType } = require('./utils');

const IG_BASE = 'https://www.instagram.com';

/**
 * Inicia sesión en Instagram.
 */
async function login(page, username, password) {
  console.log('[instagram] Navegando a la página de login...');
  await page.goto(`${IG_BASE}/accounts/login/`, { waitUntil: 'networkidle2' });
  await randomDelay(3, 6);

  // Aceptar cookies si aparece el modal
  try {
    const cookieBtn = await page.$x("//button[contains(text(),'Allow') or contains(text(),'Aceptar') or contains(text(),'Accept')]");
    if (cookieBtn.length > 0) {
      await cookieBtn[0].click();
      await randomDelay(2, 4);
    }
  } catch (_) { /* Sin modal de cookies */ }

  console.log('[instagram] Ingresando credenciales...');
  await humanType(page, 'input[name="username"]', username);
  await randomDelay(1, 2);
  await humanType(page, 'input[name="password"]', password);
  await randomDelay(1, 2);

  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }),
    page.click('button[type="submit"]'),
  ]);

  // Descartar modales post-login ("Guardar información", "Notificaciones")
  await randomDelay(4, 7);
  for (const text of ['Not Now', 'Ahora no', 'Not now']) {
    try {
      const btn = await page.$x(`//button[contains(text(),'${text}')]`);
      if (btn.length > 0) { await btn[0].click(); await randomDelay(2, 4); }
    } catch (_) { /* Modal no presente */ }
  }

  console.log('[instagram] Sesión iniciada correctamente.');
}

/**
 * Busca posts del hashtag y recolecta URLs de perfiles únicos.
 */
async function collectProfilesFromHashtag(page, hashtag, maxAccounts) {
  const url = `${IG_BASE}/explore/tags/${hashtag}/`;
  console.log(`[instagram] Buscando hashtag: #${hashtag}`);
  await page.goto(url, { waitUntil: 'networkidle2' });
  await randomDelay(5, 10);

  const profileUrls = new Set();

  // Hacer scroll para cargar más posts
  for (let scroll = 0; scroll < 5 && profileUrls.size < maxAccounts; scroll++) {
    const links = await page.$$eval('article a[href*="/p/"]', (anchors) =>
      anchors.map((a) => a.href)
    );

    for (const postUrl of links) {
      if (profileUrls.size >= maxAccounts) break;

      try {
        await page.goto(postUrl, { waitUntil: 'networkidle2' });
        await randomDelay(5, 12);

        const profileLink = await page.$eval(
          'header a[href^="/"]',
          (a) => a.href
        ).catch(() => null);

        if (profileLink && !profileUrls.has(profileLink)) {
          profileUrls.add(profileLink);
          console.log(`[instagram] Perfil encontrado (${profileUrls.size}/${maxAccounts}): ${profileLink}`);
        }

        await page.goBack({ waitUntil: 'networkidle2' });
        await randomDelay(5, 10);
      } catch (err) {
        console.warn(`[instagram] Error procesando post ${postUrl}: ${err.message}`);
      }
    }

    // Scroll para cargar más contenido
    await page.evaluate(() => window.scrollBy(0, window.innerHeight * 3));
    await randomDelay(3, 6);
  }

  return [...profileUrls];
}

/**
 * Extrae datos de un perfil de Instagram.
 * @returns {{ username, fullName, bio, followers }}
 */
async function scrapeProfile(page, profileUrl) {
  console.log(`[instagram] Extrayendo perfil: ${profileUrl}`);
  await page.goto(profileUrl, { waitUntil: 'networkidle2' });
  await randomDelay(5, 10);

  try {
    const data = await page.evaluate(() => {
      // Nombre de usuario desde la URL o el header
      const usernameEl = document.querySelector('h2') || document.querySelector('h1');
      const username = usernameEl ? usernameEl.innerText.trim() : window.location.pathname.replace(/\//g, '');

      // Nombre real
      const fullNameEl = document.querySelector('header section h1') ||
                         document.querySelector('span[class*="fullName"]');
      const fullName = fullNameEl ? fullNameEl.innerText.trim() : '';

      // Biografía
      const bioEl = document.querySelector('header section > div:last-child span') ||
                    document.querySelector('div[class*="biography"] span') ||
                    document.querySelector('meta[name="description"]');
      const bio = bioEl
        ? (bioEl.tagName === 'META' ? bioEl.getAttribute('content') : bioEl.innerText.trim())
        : '';

      // Seguidores — busca el li con "seguidores" o "followers"
      const statsItems = [...document.querySelectorAll('li')];
      let followers = 'N/D';
      for (const li of statsItems) {
        if (/follower|seguidor/i.test(li.innerText)) {
          const numEl = li.querySelector('span[title]') || li.querySelector('span');
          if (numEl) { followers = numEl.getAttribute('title') || numEl.innerText.trim(); break; }
        }
      }

      return { username, fullName, bio, followers };
    });

    return { ...data, profileUrl };
  } catch (err) {
    console.warn(`[instagram] No se pudo extraer ${profileUrl}: ${err.message}`);
    return { username: profileUrl, fullName: '', bio: '', followers: 'N/D', profileUrl };
  }
}

module.exports = { login, collectProfilesFromHashtag, scrapeProfile };
