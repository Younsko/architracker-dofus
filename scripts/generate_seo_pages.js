import { mkdir, rm, writeFile } from 'node:fs/promises';
import { ALL_DATA } from '../data/monsters.js';
import { getMonsterPrimarySubzone, getMonsterPrimaryZone, getMonsterSubzones, getMonsterZones } from '../data/monsterZones.js';

const SITE_URL = 'https://architracker.netlify.app';
const PUBLIC_DIR = new URL('../public/', import.meta.url);
const ARCHI_DIR = new URL('../public/archimonstres/', import.meta.url);
const ZONE_DIR = new URL('../public/zones/', import.meta.url);

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`´']/g, '-')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pageShell({ title, description, canonical, body }) {
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${SITE_URL}/logo.png">
  <link rel="icon" href="/logo.png">
  <style>
    body{margin:0;font-family:Inter,Arial,sans-serif;background:#08080d;color:#f0f0f5}
    main{max-width:920px;margin:0 auto;padding:36px 20px}
    a{color:#d4a853;text-decoration:none}
    .card{border:1px solid #252535;border-radius:12px;background:#12121a;padding:24px}
    .hero{display:grid;grid-template-columns:104px 1fr;gap:20px;align-items:center}
    img{max-width:104px;max-height:104px;object-fit:contain}
    h1{margin:0 0 8px;font-size:clamp(28px,4vw,42px);line-height:1.05}
    p,li{color:#b9b9c7;line-height:1.6}
    .meta{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
    .pill{border:1px solid #3d3d55;border-radius:999px;padding:6px 10px;color:#f0f0f5;background:#1a1a28}
    .cta{display:inline-block;margin-top:18px;border-radius:8px;background:#d4a853;color:#17100a;font-weight:700;padding:10px 14px}
  </style>
</head>
<body>
  <main>${body}</main>
</body>
</html>`;
}

function monsterPage(monster) {
  const zone = getMonsterPrimaryZone(monster.id);
  const subzone = getMonsterPrimarySubzone(monster.id);
  const title = `${monster.name} - Archimonstre Dofus Ocre`;
  const description = `${monster.name}, ${monster.type === 'archi' ? 'archimonstre' : 'boss'} de l'Éternelle Moisson étape ${monster.step}. Zone: ${zone}${subzone ? `, secteur: ${subzone}` : ''}.`;
  const canonical = `${SITE_URL}/archimonstres/${slugify(monster.name)}/`;
  return pageShell({
    title,
    description,
    canonical,
    body: `
      <article class="card">
        <div class="hero">
          ${monster.img ? `<img src="${monster.img}" alt="${escapeHtml(monster.name)}">` : '<img src="/logo.png" alt="">'}
          <div>
            <h1>${escapeHtml(monster.name)}</h1>
            <p>${escapeHtml(description)}</p>
            <div class="meta">
              <span class="pill">Étape ${monster.step}</span>
              <span class="pill">${escapeHtml(zone)}</span>
              ${subzone ? `<span class="pill">${escapeHtml(subzone)}</span>` : ''}
            </div>
          </div>
        </div>
        <p>Retrouve ${escapeHtml(monster.name)} dans ArchiTracker pour suivre ta progression, filtrer les zones et consulter les prix communautaires par serveur.</p>
        <a class="cta" href="/">Ouvrir ArchiTracker</a>
      </article>`
  });
}

function zonePage(zone, monsters) {
  const title = `${zone} - Archimonstres Dofus Ocre`;
  const description = `Liste des archimonstres de la zone ${zone} pour la quête du Dofus Ocre, avec secteurs et étapes de l'Éternelle Moisson.`;
  const canonical = `${SITE_URL}/zones/${slugify(zone)}/`;
  const subzones = [...new Set(monsters.flatMap(monster => getMonsterSubzones(monster.id)))].sort((a, b) => a.localeCompare(b, 'fr'));
  return pageShell({
    title,
    description,
    canonical,
    body: `
      <article class="card">
        <h1>${escapeHtml(zone)}</h1>
        <p>${escapeHtml(description)}</p>
        <div class="meta">
          <span class="pill">${monsters.length} archimonstre${monsters.length > 1 ? 's' : ''}</span>
          <span class="pill">${subzones.length} secteur${subzones.length > 1 ? 's' : ''}</span>
        </div>
        <h2>Archimonstres</h2>
        <ul>
          ${monsters.map(monster => `<li><a href="/archimonstres/${slugify(monster.name)}/">${escapeHtml(monster.name)}</a> · étape ${monster.step} · ${escapeHtml(getMonsterPrimarySubzone(monster.id) || zone)}</li>`).join('')}
        </ul>
        <a class="cta" href="/">Filtrer cette zone dans ArchiTracker</a>
      </article>`
  });
}

async function main() {
  await rm(ARCHI_DIR, { recursive: true, force: true });
  await rm(ZONE_DIR, { recursive: true, force: true });
  await mkdir(ARCHI_DIR, { recursive: true });
  await mkdir(ZONE_DIR, { recursive: true });

  const archis = ALL_DATA.filter(monster => monster.type === 'archi');
  const urls = ['/'];

  for (const monster of archis) {
    const dir = new URL(`${slugify(monster.name)}/`, ARCHI_DIR);
    await mkdir(dir, { recursive: true });
    await writeFile(new URL('index.html', dir), monsterPage(monster), 'utf8');
    urls.push(`/archimonstres/${slugify(monster.name)}/`);
  }

  const zoneMap = new Map();
  for (const monster of archis) {
    for (const zone of getMonsterZones(monster.id)) {
      const list = zoneMap.get(zone) || [];
      list.push(monster);
      zoneMap.set(zone, list);
    }
  }

  for (const [zone, monsters] of [...zoneMap.entries()].sort((a, b) => a[0].localeCompare(b[0], 'fr'))) {
    const dir = new URL(`${slugify(zone)}/`, ZONE_DIR);
    await mkdir(dir, { recursive: true });
    await writeFile(new URL('index.html', dir), zonePage(zone, monsters), 'utf8');
    urls.push(`/zones/${slugify(zone)}/`);
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(path => `  <url>
    <loc>${SITE_URL}${path}</loc>
    <changefreq>${path === '/' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${path === '/' ? '1.0' : path.startsWith('/zones/') ? '0.8' : '0.7'}</priority>
  </url>`).join('\n')}
</urlset>
`;
  await writeFile(new URL('sitemap.xml', PUBLIC_DIR), sitemap, 'utf8');
  console.log(`Generated ${archis.length} archimonster pages, ${zoneMap.size} zone pages and sitemap.xml`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
