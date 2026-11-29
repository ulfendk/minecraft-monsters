// Builds the GitHub Pages site into build/site/.
// The latest release is looked up in the browser (GitHub API), with the version
// from package.json as the fallback, so the page stays current between deploys.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { build } from './build.mjs';
import { render, sheet } from './render.mjs';
import { items } from '../src/items.mjs';
import { LANGUAGES, NAMES, STRINGS } from '../src/i18n.mjs';
import { FILE_NAME as F } from '../src/lib/constants.mjs';

const OUT = 'build/site';
const RP = 'build/resource_pack';
const repo = process.env.GITHUB_REPOSITORY ?? process.env.SITE_REPO ?? 'ulfendk/minecraft-monsters';
const [owner, name] = repo.split('/');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function upscale(buf, k) {
  const src = PNG.sync.read(buf);
  const out = new PNG({ width: src.width * k, height: src.height * k });
  for (let y = 0; y < out.height; y++)
    for (let x = 0; x < out.width; x++) {
      const s = ((Math.floor(y / k) * src.width) + Math.floor(x / k)) * 4;
      out.data.set(src.data.subarray(s, s + 4), (y * out.width + x) * 4);
    }
  return PNG.sync.write(out);
}

const { monsters, models, version } = await build({ quiet: true });
await mkdir(join(OUT, 'img', 'monsters'), { recursive: true });
await mkdir(join(OUT, 'img', 'items'), { recursive: true });

// Every monster at the same scale, standing on the ground.
for (const m of monsters) {
  const { geo, texture } = models[m.id];
  await writeFile(join(OUT, 'img', 'monsters', `${m.id}.png`), render(geo.geometry, texture, { yaw: 35, size: 320, scale: 4.1, floor: true }));
}
// All of them side by side, for the README.
const lineupCell = 240;
await writeFile(join(OUT, 'img', 'lineup.png'), sheet(monsters.map((m) => render(models[m.id].geo.geometry, models[m.id].texture, { yaw: 35, size: lineupCell, scale: 3, floor: true })), { cols: 8, cell: lineupCell }));
// The Zombie King's castle, outside and cut away.
const { castleArt } = await import('./castle-art.mjs');
await writeFile(join(OUT, 'img', 'castle.png'), castleArt({ a: 10 }));
await writeFile(join(OUT, 'img', 'castle_inside.png'), castleArt({ a: 10, cut: 3 }));
for (const item of items) await writeFile(join(OUT, 'img', 'items', `${item.id}.png`), upscale(item.icon, 4));
await copyFile(join(RP, 'pack_icon.png'), join(OUT, 'img', 'icon.png'));
await copyFile(join(RP, 'pack_icon.png'), join(OUT, 'favicon.png'));

const releases = `https://github.com/${repo}/releases`;
const dl = (file) => `${releases}/latest/download/${file}`;

const ROOT_URL = `https://${owner}.github.io/${name}/`;
// The index of all our mods, which every mod's site links back to.
const INDEX_URL = `https://${owner}.github.io/minecraft-index/`;

/** Builds the page for one language. Pages for other languages live in a subfolder. */
function page(lang) {
  const L = LANGUAGES[lang];
  const t = STRINGS[lang];
  const up = L.dir ? '../' : '';
  const link = (href) => (text) => `<a href="${href}">${esc(text)}</a>`;
  const home = `${INDEX_URL}${L.dir ? L.dir + '/' : ''}`;
  const names = NAMES[L.locale];

  const monsterHtml = monsters.map((m) => {
    const [where, power] = t.monsters[m.id];
    return `
      <article class="card ${m.id}">
        <div class="portrait"><img src="${up}img/monsters/${m.id}.png" alt="${esc(names.monsters[m.id])}" loading="lazy" width="320" height="320"></div>
        <div class="card-body">
          <h3>${esc(names.monsters[m.id])}</h3>
          <p><b>${esc(t.powerLabel)}:</b> ${esc(power)}</p>
          <p class="meta"><b>${esc(t.whereLabel)}:</b> ${esc(where)}</p>
          <p class="meta drop"><img src="${up}img/items/${m.drop}.png" alt="" width="32" height="32"><span><b>${esc(t.dropLabel)}:</b> ${esc(names.items[m.drop])}</span></p>
        </div>
      </article>`;
  }).join('');

  const itemHtml = items.map((i) => `
        <li><img src="${up}img/items/${i.id}.png" alt="" width="48" height="48"><span>${esc(names.items[i.id])}</span></li>`).join('');

  const switcher = Object.entries(LANGUAGES)
    .filter(([code]) => code !== lang)
    .map(([code, other]) => `<a class="lang" href="${up}${other.dir ? other.dir + '/' : ''}" hreflang="${other.htmlLang}" lang="${other.htmlLang}">${esc(other.label)}</a>`)
    .join('');
  const alternates = Object.values(LANGUAGES)
    .map((other) => `<link rel="alternate" hreflang="${other.htmlLang}" href="${ROOT_URL}${other.dir ? other.dir + '/' : ''}">`)
    .join('\n');

const html = `<!doctype html>
<html lang="${L.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.description)}">
${alternates}
<link rel="icon" href="${up}favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@500&display=swap" rel="stylesheet">
<style>
:root {
  --bg: #f5f0ed; --surface: #ffffff; --ink: #241a18; --muted: #6a5c58; --line: #e4d8d2;
  --accent: #b8420e; --accent-ink: #fff; --accent-2: #3d6a8a; --chip: #f0e6e0; --hero-from: #12080a; --hero-to: #8a2c12;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #141011; --surface: #1e1819; --ink: #f0e8e4; --muted: #b5a8a2; --line: #3a2e2c;
    --accent: #ff9a52; --accent-ink: #1a0c06; --accent-2: #8fb8d8; --chip: #2e2422; --hero-from: #0a0405; --hero-to: #5e1d0c;
  }
}
:root[data-theme="dark"] {
  --bg: #141011; --surface: #1e1819; --ink: #f0e8e4; --muted: #b5a8a2; --line: #3a2e2c;
  --accent: #ff9a52; --accent-ink: #1a0c06; --accent-2: #8fb8d8; --chip: #2e2422; --hero-from: #0a0405; --hero-to: #5e1d0c;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
img { image-rendering: pixelated; max-width: 100%; }
a { color: var(--accent); }
h1, h2, h3 { font-family: "Pixelify Sans", system-ui, sans-serif; font-weight: 500; line-height: 1.15; letter-spacing: .01em; }
.wrap { max-width: 1100px; margin: 0 auto; padding: 0 16px; }
header.hero { color: #fff8ec; background: linear-gradient(180deg, var(--hero-from), var(--hero-to)); padding: 48px 0 56px; }
.hero .wrap { display: grid; grid-template-columns: auto 1fr; gap: 32px; align-items: center; }
.hero img.icon { width: 160px; height: 160px; border-radius: 12px; box-shadow: 0 8px 30px rgb(0 0 0 / .35); }
.hero h1 { font-size: clamp(2.2rem, 6vw, 3.6rem); margin: 0 0 8px; }
.hero p { margin: 0 0 20px; font-size: 1.15rem; max-width: 52ch; color: #dfe3f7; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.btn { display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; border-radius: 10px; font-weight: 700; text-decoration: none; background: #ffd36b; color: #2b1d0e; box-shadow: 0 3px 0 #b8862c; }
.btn:hover { transform: translateY(-1px); }
.btn.ghost { background: transparent; color: #fff3df; box-shadow: inset 0 0 0 2px rgb(255 243 223 / .6); }
.version { font-size: .95rem; color: #dfe3f7; }
.which { margin: 16px 0 6px; background: rgb(0 0 0 / .22); border: 1px solid rgb(255 243 223 / .35); border-radius: 10px; padding: 10px 14px; max-width: 62ch; font-size: .95rem; color: #fff3df; }
.which b { color: #fff; }
.hero .langs { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: -28px; margin-bottom: 8px; }
.hero .langs a { color: #fff3df; font-weight: 600; text-decoration: none; padding: 4px 12px; border-radius: 999px; box-shadow: inset 0 0 0 1.5px rgb(255 243 223 / .55); font-size: .9rem; }
.hero .langs a:hover { background: rgb(255 255 255 / .12); }
.version strong { color: #fff; }
main section { padding: 48px 0 8px; }
h2 { font-size: 2rem; margin: 0 0 8px; }
.lede { color: var(--muted); margin: 0 0 24px; max-width: 70ch; }
.steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; padding: 0; list-style: none; counter-reset: s; }
.steps li { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px 16px 16px 56px; position: relative; }
.steps li::before { counter-increment: s; content: counter(s); position: absolute; left: 16px; top: 14px; width: 28px; height: 28px; border-radius: 50%; background: var(--accent); color: var(--accent-ink); display: grid; place-items: center; font-weight: 700; }
.note { color: var(--muted); font-size: .92rem; }
h3.edition { margin: 18px 0 10px; font: 700 1.15rem/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }
.portrait { aspect-ratio: 1; display: grid; place-items: center; }
/* Each monster in its own habitat: sky above, ground below. */
.rock_golem .portrait { background: linear-gradient(180deg, #2a3044 0, #59627a 70%, #6e6a64 70%); }
.lava_fiend .portrait { background: linear-gradient(180deg, #2a0c08 0, #6a1e0c 70%, #ff7a1a 70%, #c2410c 100%); }
.earth_titan .portrait { background: linear-gradient(180deg, #16203a 0, #3a5070 70%, #4f7a2a 70%); }
.water_elemental .portrait { background: linear-gradient(180deg, #0c1830 0, #1f4a78 62%, #1f5fa8 62%, #0c2a52 100%); }
.air_elemental .portrait { background: linear-gradient(180deg, #2a3446 0, #8090a8 75%, #b8c4d2 75%); }
.fire_elemental .portrait { background: linear-gradient(180deg, #1a0c10 0, #6a2a1a 70%, #c9a15a 70%); }
.demon_brute .portrait { background: linear-gradient(180deg, #1a0606 0, #4a0e0a 70%, #6a1410 70%, #2a0806 100%); }
.demon_imp .portrait { background: linear-gradient(180deg, #160a14 0, #3a1030 70%, #4a2a40 70%); }
.zombie_king .portrait { background: linear-gradient(180deg, #0e1424 0, #2a3450 70%, #3a4a2a 70%); }
.skeletal_mutant .portrait { background: linear-gradient(180deg, #101018 0, #2e2c3a 70%, #4a4436 70%); }
.mutant_creeper .portrait { background: linear-gradient(180deg, #0c1a14 0, #24402e 70%, #3f6a2a 70%); }
.card .meta { color: var(--muted); font-size: .95rem; }
.card .drop { display: flex; align-items: center; gap: 8px; margin-bottom: 0; }
.portrait img { width: 100%; height: auto; }
.card-body { padding: 14px 16px 16px; }
.card h3 { margin: 0; font: 700 1.3rem/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; }
.card p { margin: 0 0 10px; }
.castle { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; }
.castle figure { margin: 0; background: linear-gradient(180deg, #16203a 0, #3a5070 100%); border: 1px solid var(--line); border-radius: 14px; padding: 12px; }
.castle img { width: 100%; height: auto; image-rendering: pixelated; }
.castle figcaption { color: #e8e4f0; font-size: .92rem; padding-top: 6px; }
.features { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
.feature { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 18px; }
.feature h3 { margin: 0 0 6px; font: 700 1.1rem/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; }
.feature p { margin: 0; color: var(--muted); }
.items { display: flex; flex-wrap: wrap; gap: 12px; list-style: none; padding: 0; }
.items li { display: flex; align-items: center; gap: 10px; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 8px 14px 8px 8px; }
footer { margin-top: 56px; padding: 28px 0 40px; border-top: 1px solid var(--line); color: var(--muted); font-size: .9rem; }
@media (max-width: 640px) {
  .hero .wrap { grid-template-columns: 1fr; text-align: center; justify-items: center; }
  .hero img.icon { width: 112px; height: 112px; }
  .actions { justify-content: center; }
}
.reload { display: inline-grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: inherit; box-shadow: inset 0 0 0 1.5px currentColor; cursor: pointer; vertical-align: middle; }
.reload:hover, .reload:focus-visible { background: rgb(255 255 255 / .12); }
.reload svg { width: 16px; height: 16px; }
.langs span, .langs { align-items: center; }
.langs span { display: inline-flex; gap: 8px; }
.langs { gap: 8px; }
</style>
</head>
<body>
<header class="hero">
  <nav class="langs wrap"><a class="home" href="${home}">← ${esc(t.allMods)}</a><span>${switcher}<button class="reload" type="button" aria-label="${lang === 'da' ? 'Genindlæs' : 'Reload'}" title="${lang === 'da' ? 'Genindlæs' : 'Reload'}" onclick="location.replace(location.pathname + '?r=' + Date.now() + location.hash)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg></button></span></nav>
  <div class="wrap">
    <img class="icon" src="${up}img/icon.png" alt="" width="160" height="160">
    <div>
      <h1>${esc(t.name)}</h1>
      <p>${esc(t.tagline)}</p>
      <div class="actions">
        <a class="btn" id="download" href="${dl(`${F}.mcaddon`)}">⬇ ${esc(t.download)}</a>
        <a class="btn" href="${dl(`${F}-fabric.jar`)}">⬇ ${esc(t.downloadJava)}</a>
        <a class="btn ghost" href="${releases}">${esc(t.allVersions)}</a>
      </div>
      <p class="which">${t.which}</p>
      <p class="version" id="version">${esc(t.latestVersion)}: <strong>${esc(version)}</strong></p>
    </div>
  </div>
</header>
<main class="wrap">
  <section id="install">
    <h2>${esc(t.install)}</h2>
    <h3 class="edition">${esc(t.bedrockTitle)}</h3>
    <ol class="steps">
${t.steps(`<a href="${dl(`${F}.mcaddon`)}">${F}.mcaddon</a>`).map((step) => `      <li>${step}</li>`).join('\n')}
    </ol>
    <p class="note">${t.serverNote(link(dl(`${F}_BP.mcpack`)), link(dl(`${F}_RP.mcpack`)))}</p>
    <h3 class="edition">${esc(t.javaTitle)}</h3>
    <ol class="steps">
${t.javaSteps(
    `<a href="${dl(`${F}-fabric.jar`)}">${F}-fabric.jar</a>`,
    '<a href="https://fabricmc.net/use/installer/">Fabric Loader</a>',
    '<a href="https://modrinth.com/mod/fabric-api">Fabric API</a>',
    '<a href="https://modrinth.com/mod/geckolib">GeckoLib</a>',
  ).map((step) => `      <li>${step}</li>`).join('\n')}
    </ol>
    <h3 class="edition">${esc(t.upgradeTitle)}</h3>
    <ol class="steps">
${t.upgradeSteps.map((step) => `      <li>${step}</li>`).join('\n')}
    </ol>
    <p class="note">${t.upgradeServer}</p>
    <p>${t.upgradeJava}</p>
  </section>

  <section id="monsters">
    <h2>${esc(t.monstersTitle)}</h2>
    <p class="lede">${esc(t.monstersLede)}</p>
    <div class="grid">${monsterHtml}
    </div>
  </section>

  <section id="castle">
    <h2>${esc(t.castleTitle)}</h2>
    <p class="lede">${esc(t.castleLede)}</p>
    <div class="castle">
      <figure><img src="${up}img/castle.png" alt="${esc(t.castleTitle)}" loading="lazy" width="464" height="384"><figcaption>${esc(t.castleOutside)}</figcaption></figure>
      <figure><img src="${up}img/castle_inside.png" alt="" loading="lazy" width="464" height="384"><figcaption>${esc(t.castleInside)}</figcaption></figure>
    </div>
  </section>

  <section id="features">
    <h2>${esc(t.featuresTitle)}</h2>
    <div class="features">
${t.features.map(([title, text]) => `      <div class="feature"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`).join('\n')}
    </div>
  </section>

  <section id="items">
    <h2>${esc(t.itemsTitle)}</h2>
    <p class="lede">${esc(t.itemsLede)}</p>
    <ul class="items">${itemHtml}
    </ul>
  </section>
</main>
<footer>
  <div class="wrap">
    <p>${t.footerSource(link(`https://github.com/${repo}`), link(`https://github.com/${repo}/issues`))}</p>
    <p>${esc(t.footerLegal)}</p>
    <p>${lang === 'da' ? 'Kan du lide vores mods? Støt os på' : 'Enjoy our mods? Support us on'} ${link('https://github.com/sponsors/ulfendk')('GitHub Sponsors')} · ${link('https://buymeacoffee.com/ulfendk')('Buy Me a Coffee')}</p>
    <p>${link(home)(`← ${t.allMods}`)}</p>
  </div>
</footer>
<script>
// Latest release from GitHub
fetch('https://api.github.com/repos/${owner}/${name}/releases/latest')
  .then((r) => (r.ok ? r.json() : null))
  .then((rel) => {
    if (!rel || !rel.tag_name) return;
    const date = new Date(rel.published_at).toLocaleDateString('${L.dateLocale}', { year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('version').innerHTML = '${t.latestVersion}: <strong>' + rel.tag_name.replace(/^v/, '') + '</strong> · ${t.released} ' + date;
  })
  .catch(() => {});

// Reload when a new release has been published. The site is redeployed with every release
// and writes version.json; compare it with the version this page was built with.
const PAGE_VERSION = '${version}';
let reloading = false;
function checkForUpdate() {
  if (reloading || document.hidden) return;
  fetch('${up}version.json?t=' + Date.now(), { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((v) => {
      if (!v || !v.version || v.version === PAGE_VERSION) return;
      // Reload once per new version: if the cached page is still the old one, don't loop.
      let tried = null;
      try { tried = sessionStorage.getItem('elemental-monsters-reloaded-for'); } catch {}
      if (tried === v.version) return;
      try { sessionStorage.setItem('elemental-monsters-reloaded-for', v.version); } catch {}
      reloading = true;
      location.reload();
    })
    .catch(() => {});
}
setInterval(checkForUpdate, 10 * 60 * 1000);
checkForUpdate();
document.addEventListener('visibilitychange', checkForUpdate);
</script>
</body>
</html>
`;
  return html;
}

for (const [lang, L] of Object.entries(LANGUAGES)) {
  const dir = join(OUT, L.dir);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), page(lang));
}
await writeFile(join(OUT, '.nojekyll'), '');
await writeFile(join(OUT, 'version.json'), JSON.stringify({ version }) + '\n');
console.log(`Site written to ${OUT}/ (${Object.keys(LANGUAGES).join(' + ')}, repo ${repo})`);
