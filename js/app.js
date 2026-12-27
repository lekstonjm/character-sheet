import * as M from './model.js';
import { loadAll, saveAll, getTemplate, setTemplate } from './store.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const by = k => (a, b) => (a[k] < b[k] ? 1 : -1);

let chars = [], c = null, tab = 'combat';

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 5000);
}
function persist() {
  try { saveAll(chars); return true; } catch (e) {
    toast('Enregistrement impossible : ' + e.message);
    return false;
  }
}
function touch() { c.updated = Date.now(); persist(); refresh(); }

function ask(title, html, buttons) {
  const d = $('#dlg');
  d.innerHTML = `<h2>${esc(title)}</h2>${html}<div class="row">${buttons.map(([v, l, k = '']) =>
    `<button class="btn ${k}" value="${v}">${esc(l)}</button>`).join('')}</div>`;
  return new Promise(ok => {
    d.returnValue = '';
    d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); };
    d.onclose = () => ok(d.returnValue);
    d.showModal();
  });
}
function pick(accept) {
  const f = $('#file');
  f.accept = accept; f.value = '';
  return new Promise(ok => {
    f.onchange = () => ok(f.files[0] || null);
    f.oncancel = () => ok(null);
    f.click();
  });
}
function download(data, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const slug = s => (s || 'personnage').normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || 'personnage';

/* ---------- Champs ---------- */
const at = (o, p) => p.split('.').reduce((x, k) => x[k], o);
function put(p, v) {
  const ks = p.split('.'), last = ks.pop();
  ks.reduce((x, k) => x[k], c)[last] = v;
}
// Le pavé « numeric » d'iOS n'a pas de touche moins.
const SIGNED = /(\.b|Bonus|\.value)$/;
const inp = (k, extra = '') => {
  const v = at(c, k);
  if (typeof v === 'boolean') return `<input type="checkbox" data-k="${k}" ${v ? 'checked' : ''} ${extra}>`;
  return `<input ${typeof v === 'number' ? 'type="number"' + (SIGNED.test(k) ? '' : ' inputmode="numeric"') : 'type="text"'} data-k="${k}" value="${esc(v)}" ${extra}>`;
};
const F = (label, k, extra) => `<label class="f"><span>${label}</span>${inp(k, extra)}</label>`;
const A = (label, k) => `<label class="f area"><span>${label}</span><textarea data-k="${k}">${esc(at(c, k))}</textarea></label>`;
const C = (label, k) => `<label class="check">${inp(k)}${label}</label>`;
const O = (label, k) => `<div class="stat"><span>${label}</span><output data-c="${k}"></output></div>`;
const card = (title, body, cls = '') => `<section class="card ${cls}">${title ? `<h2>${title}</h2>` : ''}${body}</section>`;
const pips = (k, n, label) => `<span class="pips">${Array.from({ length: n }, (_, i) =>
  `<input type="checkbox" data-pip="${k}" data-i="${i}" ${i < at(c, k) ? 'checked' : ''} aria-label="${label} ${i + 1}">`).join('')}</span>`;

const calc = {
  prof: c => M.sign(M.prof(c)), init: c => M.sign(M.initiative(c)), passive: M.passive,
  dc: M.spellDc, satk: c => M.sign(M.spellAtk(c)), smod: c => M.sign(M.spellMod(c)),
};
const fx = path => c => { 
  const f = M.forced(c, path), n = M.added(c, path);
  return f !== null ? `(= ${f})` : n ? `(${M.sign(n)})` : '';
};
for (const a in M.ABILITIES) {
  calc['fx.saves.' + a] = fx('saves.' + a);
  calc['fx.abilities.' + a] = c => (M.score(c, a) === c.abilities[a] ? '' : `→ ${M.score(c, a)}`);
  calc['mod.' + a] = c => M.sign(M.mod(c, a));
  calc['save.' + a] = c => M.sign(M.save(c, a));
}
for (const s in M.SKILLS) {
  calc['skill.' + s] = c => M.sign(M.skill(c, s));
  calc['fx.skills.' + s] = fx('skills.' + s);
}

function refresh() {
  app.querySelectorAll('[data-c]').forEach(o => { o.textContent = calc[o.dataset.c](c); });
  app.querySelectorAll('[data-masked]').forEach(o => {
    o.textContent = c && M.masked(c, c.effects[o.dataset.masked]) ? 'Sans effet : la valeur est fixée par un autre effet.' : '';
  });
  const m = $('.meter i');
  if (m) m.style.width = (c.hpMax > 0 ? Math.min(100, Math.max(0, 100 * c.hp / c.hpMax)) : 0) + '%';
  const h = $('.bar h1');
  if (h && c) h.textContent = c.name || 'Sans nom';
}

/* ---------- Panneaux ---------- */
const profBtn = (path, max, label) => {
  const p = at(c, path + '.p');
  const st = ['non maîtrisé', 'maîtrise', 'expertise'][p];
  return `<button class="pf" data-act="prof" data-path="${path}" data-max="${max}" data-p="${p}" aria-label="${label} : ${st}" title="${st}"></button>`;
};
const skillRow = (path, max, label, out) => `<div class="sk">${profBtn(path, max, label)}<output data-c="${out}"></output>
  <span>${label} <output class="fx" data-c="fx.${path}" title="Effets actifs, déjà comptés"></output></span>${inp(path + '.b', `aria-label="Bonus divers, ${label}" title="Bonus divers"`)}</div>`;

const Sel = (label, k, opts) => `<label class="f"><span>${label}</span><select data-k="${k}">${Object.entries(opts).map(([v, l]) =>
  `<option value="${v}" ${at(c, k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;

const TABS = {
  combat: ['Combat', () => `<div class="top wide"><section class="shield"><h2>Classe d’armure</h2>${inp('ac', 'aria-label="Classe d’armure"')}${C('Bouclier', 'shield')}</section>`
    + card('Points de vie', `<div class="vitals">
      <div class="hp">${F('Actuels', 'hp')}${F('Max.', 'hpMax')}${F('Temp.', 'hpTemp')}</div>
      <div class="hd">${F('Dés dépensés', 'hdSpent')}${F('Dés de vie', 'hdMax', 'placeholder="3d8"')}</div>
      <div class="death"><h3>JS contre la mort</h3>${pips('deathOk', 3, 'Succès')}<small>Réussites</small>${pips('deathKo', 3, 'Échec')}<small>Échecs</small></div></div>
      <div class="meter"><i></i></div>
      <div class="hpact"><input type="number" id="hpn" min="0" inputmode="numeric" placeholder="Valeur" aria-label="Valeur de dégâts ou de soins">
        <button class="btn" data-act="dmg">Dégâts</button><button class="btn" data-act="heal">Soins</button><button class="btn" data-act="rest">Repos long</button></div>`) + '</div>'
    + `<div class="plaques wide">${card('Initiative', `<output data-c="init"></output><label class="adj">bonus ${inp('initBonus')}</label>`)}
      ${card('Vitesse', inp('speed', 'placeholder="9 m" aria-label="Vitesse"'))}${card('Cat. de taille', inp('size', 'placeholder="M" aria-label="Catégorie de taille"'))}
      ${card('Perception passive', '<output data-c="passive"></output>')}${card('Inspiration héroïque', inp('inspiration', 'class="star" aria-label="Inspiration héroïque"'))}</div>`
    + card('Armes et sorts mineurs offensifs', c.weapons.map((_, i) => `<div class="item wpn">
        ${F('Nom', `weapons.${i}.name`)}${F('Att. / DD', `weapons.${i}.atk`)}${F('Dégâts et type', `weapons.${i}.dmg`)}
        <div class="last">${F('Notes', `weapons.${i}.notes`)}<button class="btn ghost noprint" data-act="delw" data-i="${i}" aria-label="Supprimer l’arme">✕</button></div></div>`).join('')
      + '<button class="btn noprint" data-act="addw">Ajouter une arme</button>', 'wide')],

  skills: ['Compétences', () => card('', `<div class="g3">${O('Bonus de maîtrise', 'prof')}${F('Ajustement', 'profBonus')}${O('Percep. passive', 'passive')}</div>
      <p class="hint noprint">Touchez le rond pour passer de non maîtrisé à maîtrise, puis à expertise. La case de droite ajoute un bonus divers.</p>`, 'wide')
    + Object.entries(M.ABILITIES).map(([a, name]) => `<section class="card"><h2>${name}</h2><div class="abil"><div class="disc"><output data-c="mod.${a}"></output><small>Modificateur</small></div><div class="score">${inp('abilities.' + a, `aria-label="Valeur de ${name}"`)}<small>Valeur <output class="fx" data-c="fx.abilities.${a}" title="Valeur avec les effets"></output></small></div></div>
      ${skillRow('saves.' + a, 1, 'Jet de sauvegarde', 'save.' + a)}
      ${Object.entries(M.SKILLS).filter(([, s]) => s[1] === a).map(([k, s]) => skillRow('skills.' + k, 2, s[0], 'skill.' + k)).join('')}</section>`).join('')
    + card('Objets magiques, malédictions et autres effets', `<p class="hint noprint">Facultatif. « Ajoute » : les effets se cumulent, une valeur négative donne un malus. « Fixe à » : impose la valeur, sans aucun cumul ; s’il y en a plusieurs, le dernier de la liste l’emporte.</p>`
      + c.effects.map((_, i) => `<div class="item eff">${inp(`effects.${i}.on`, 'aria-label="Effet actif" title="Actif"')}${F('Nom', `effects.${i}.name`)}
        <button class="btn ghost noprint" data-act="dele" data-i="${i}" aria-label="Supprimer l’effet">✕</button>
        <div class="more">${Sel('Type', `effects.${i}.kind`, M.EFFECT_KINDS)}${Sel('Modifie', `effects.${i}.target`, M.TARGETS)}${Sel('Opération', `effects.${i}.mode`, M.EFFECT_MODES)}${F('Valeur', `effects.${i}.value`)}</div><output class="masked" data-masked="${i}"></output></div>`).join('')
      + '<button class="btn noprint" data-act="adde">Ajouter un effet</button>', 'wide')],

  features: ['Aptitudes', () => card('Aptitudes de classe', A('', 'features').replace('<span></span>', ''), 'wide')
    + card('Traits d’espèce', A('', 'traits').replace('<span></span>', '')) + card('Dons', A('', 'feats').replace('<span></span>', ''))
    + card('Formations et maîtrises', `<div class="hint">Armures</div><div class="row">${Object.entries(M.ARMORS).map(([k, l]) => C(l, 'armor.' + k)).join('')}</div>
      ${A('Armes', 'weaponProf')}${A('Outils', 'toolProf')}`)],

  spells: ['Sorts', () => card('Incantation', `<div class="g4">
      <label class="f"><span>Caractéristique</span><select data-k="spellAbility"><option value="">Aucune</option>${Object.entries(M.ABILITIES).map(([k, l]) => `<option value="${k}" ${c.spellAbility === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${O('Modificateur', 'smod')}${O('DD des sorts', 'dc')}${O('Attaque', 'satk')}${F('Bonus au DD', 'spellDcBonus')}${F('Bonus d’attaque', 'spellAtkBonus')}</div>`, 'wide')
    + card('Emplacements de sorts', `<p class="hint noprint">Indiquez le total, puis cochez les emplacements dépensés.</p><div class="slots">${c.slots.map((s, i) => `<div class="slot"><span>Niveau ${i + 1}</span>${inp(`slots.${i}.total`, `min="0" max="9" aria-label="Total niveau ${i + 1}" data-re="1"`)}${pips(`slots.${i}.spent`, s.total, `Niveau ${i + 1}, emplacement`)}</div>`).join('')}</div>`, 'wide')
    + card('Sorts mineurs et préparés', c.spells.map((_, i) => `<div class="item spl">${F('Niveau', `spells.${i}.level`, 'min="0" max="9"')}${F('Nom', `spells.${i}.name`)}
        <div class="last">${F('Incantation', `spells.${i}.time`)}${F('Portée', `spells.${i}.range`)}${F('Notes', `spells.${i}.notes`)}
        <span title="Concentration">${C('C', `spells.${i}.c`)}</span><span title="Rituel">${C('R', `spells.${i}.r`)}</span><span title="Composante matérielle">${C('M', `spells.${i}.m`)}</span>
        <button class="btn ghost noprint" data-act="dels" data-i="${i}" aria-label="Supprimer le sort">✕</button></div></div>`).join('')
      + '<div class="row noprint"><button class="btn" data-act="adds">Ajouter un sort</button><button class="btn" data-act="sorts">Trier par niveau</button></div>', 'wide')],

  gear: ['Équipement', () => card('Équipement', A('', 'equipment').replace('<span></span>', ''), 'wide')
    + card('Monnaie', `<div class="g4">${Object.entries(M.COINS).map(([k, l]) => F(l, 'coins.' + k)).join('')}</div>`)
    + card('Objets magiques harmonisés', c.attuned.map((_, i) => `<div class="att">${inp(`attuned.${i}.on`, `aria-label="Objet ${i + 1} harmonisé"`)}${inp(`attuned.${i}.name`, `aria-label="Objet ${i + 1}"`)}</div>`).join(''))],

  identity: ['Identité', () => card('', `<div class="who"><div>${F('Nom du personnage', 'name')}
      <div class="g2">${F('Historique', 'background')}${F('Classe', 'cls')}${F('Espèce', 'species')}${F('Sous-classe', 'subclass')}</div></div>
      <div class="oval">${F('Niveau', 'level', 'min="1" max="20"')}${F('PX', 'xp')}</div></div>`, 'wide')
    + card('Alignement', inp('alignment', 'aria-label="Alignement"')) + card('Langues', inp('languages', 'aria-label="Langues"'))
    + card('Aspect', A('', 'appearance').replace('<span></span>', '')) + card('Passé et personnalité', A('', 'backstory').replace('<span></span>', ''), 'wide')],
};

/* ---------- Installation ---------- */
let installer = null;       // proposition du navigateur (Chrome, Edge, Samsung Internet)
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; });
addEventListener('appinstalled', () => { installer = null; $('[data-act=install]')?.remove(); toast('Application installée.'); });
async function install() {
  if (installer) {
    const e = installer;
    installer = null;       // une proposition ne sert qu'une fois
    await e.prompt();
    return;
  }
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const steps = ios
    ? ['Ouvrez cette page dans Safari.', 'Touchez le bouton Partager (un carré avec une flèche vers le haut).', 'Choisissez « Sur l’écran d’accueil », puis « Ajouter ».']
    : /Android/.test(navigator.userAgent)
      ? ['Ouvrez cette page dans Chrome.', 'Touchez le menu ⋮ en haut à droite.', 'Choisissez « Ajouter à l’écran d’accueil » ou « Installer l’application ».']
      : ['Ouvrez cette page dans Chrome ou Edge.', 'Cliquez sur l’icône d’installation à droite de la barre d’adresse.', 'Sur Mac avec Safari : menu Fichier, puis « Ajouter au Dock ».'];
  await ask('Installer l’application', `<ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>${chars.length && ios
    ? '<p>L’application installée peut démarrer sans vos fiches. Avant, touchez « Tout sauvegarder », puis importez ce fichier dans l’application.</p>' : ''}`, [['', 'Compris', 'main']]);
}

/* ---------- Vues ---------- */
function home() {
  c = null;
  document.title = 'Fiches de personnage D&D 2024';
  app.innerHTML = `<header class="bar"><div><h1>Mes personnages</h1></div></header><main>
    ${chars.length ? `<ul class="list">${[...chars].sort(by('updated')).map(x => `<li><a href="#${x.id}"><b>${esc(x.name || 'Sans nom')}</b>
      <small>${esc([x.species, x.cls, 'niveau ' + x.level].filter(Boolean).join(', '))}</small></a>
      <button class="btn ghost" data-act="dup" data-id="${x.id}">Dupliquer</button>
      <button class="btn ghost" data-act="del" data-id="${x.id}" aria-label="Supprimer ${esc(x.name || 'Sans nom')}">✕</button></li>`).join('')}</ul>`
    : `<div class="empty"><h2>Aucun personnage pour l’instant</h2><p>Choisissez un personnage prêt à jouer, créez une fiche vierge, ou importez une feuille officielle 2024 remplie au format PDF.</p></div>`}
    <div class="row"><button class="btn main" data-act="new">Nouveau personnage</button><button class="btn" data-act="pregen">Personnage prêt à jouer</button><button class="btn" data-act="import">Importer (PDF ou JSON)</button>
    ${chars.length ? '<button class="btn" data-act="backup">Tout sauvegarder</button>' : ''}
    ${installed() ? '' : '<button class="btn" data-act="install">Installer l’application</button>'}</div>
    <p class="hint">Les fiches restent sur cet appareil, dans ce navigateur. « Tout sauvegarder » crée un fichier à réimporter ailleurs.</p></main>`;
}
function sheet() {
  document.title = (c.name || 'Sans nom') + ' · Fiche D&D';
  app.innerHTML = `<header class="bar"><div><button class="btn" data-act="home">Personnages</button><h1></h1><button class="btn" data-act="export">Exporter</button></div></header>
    <nav class="tabs"><div role="tablist">${Object.entries(TABS).map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}" aria-controls="p-${k}">${t[0]}</button>`).join('')}</div></nav>
    <main>${Object.entries(TABS).map(([k, t]) => `<div class="panel ${k === tab ? 'on' : ''}" role="tabpanel" id="p-${k}">${t[1]()}</div>`).join('')}</main>`;
  refresh();
}
function repaint(k) { $('#p-' + k).innerHTML = TABS[k][1](); refresh(); }
function route() {
  const id = location.hash.slice(1);
  c = chars.find(x => x.id === id) || null;
  if (!c) return home();
  if (!c.name && !c.updated) tab = 'identity';
  sheet();
  scrollTo(0, 0);
}
function open(x) { location.hash = x.id; }
function add(list) {
  for (const x of list) {
    if (chars.some(y => y.id === x.id)) x.id = M.newId();
    x.updated ||= Date.now();
    chars.push(x);
  }
  persist();
}

/* ---------- Import / export ---------- */
const FR_PDF = 'https://media.dndbeyond.com/compendium-images/marketing/FR_Character_Sheet.pdf';
const EN_PDF = 'https://media.dndbeyond.com/compendium-images/free-rules/ph/character-sheet.pdf';
const askLang = () => ask('Langue de la feuille ?', '<p>Les compétences n’y sont pas dans le même ordre.</p>',
  [['fr', 'Française', 'main'], ['en', 'Anglaise'], ['', 'Annuler', 'ghost']]);
async function doImport() {
  const f = await pick('.pdf,.json,application/pdf,application/json');
  if (!f) return;
  try {
    const bytes = new Uint8Array(await f.arrayBuffer());
    let list, note = '';
    if (String.fromCharCode(...bytes.slice(0, 1024)).includes('%PDF-')) {
      const P = await import('./pdf.js');
      const lang = await P.needsLang(bytes, true) ? await askLang() : 'en';
      if (!lang) return;
      const r = await P.importPdf(bytes, lang);
      list = [r.char]; note = r.note || '';
    } else {
      const j = JSON.parse(new TextDecoder().decode(bytes));
      list = (Array.isArray(j) ? j : Array.isArray(j.characters) ? j.characters : [j]).map(M.normalize);
    }
    if (!list.length) throw new Error('aucun personnage dans ce fichier');
    add(list);
    if (list.length === 1) open(list[0]); else home();
    toast(note || (list.length === 1 ? 'Personnage importé.' : list.length + ' personnages importés.'));
  } catch (e) {
    console.error(e);
    toast('Import impossible : ' + e.message);
  }
}
async function doExport() {
  const tpl = await getTemplate().catch(() => null);
  const v = await ask('Exporter', `<p class="hint">${tpl ? 'Votre feuille officielle vierge est enregistrée sur cet appareil.'
    : `Pour remplir la feuille officielle 2024, téléchargez-la vierge (<a href="${FR_PDF}" target="_blank" rel="noopener">française</a> ou <a href="${EN_PDF}" target="_blank" rel="noopener">anglaise</a>), puis choisissez ce fichier. Il n’est demandé qu’une fois et reste sur cet appareil.`}</p>`, [
    ['pdf', tpl ? 'Feuille officielle (PDF)' : 'Choisir la feuille vierge', 'main'], ...(tpl ? [['tpl', 'Changer de feuille vierge']] : []),
    ['print', 'Imprimer cette fiche'], ['json', 'Fichier JSON'], ['', 'Annuler', 'ghost']]);
  if (v === 'json') download(JSON.stringify(c, null, 1), slug(c.name) + '.json', 'application/json');
  if (v === 'print') print();
  if (v !== 'pdf' && v !== 'tpl') return;
  try {
    const P = await import('./pdf.js');
    let sheet = tpl;
    if (!tpl || v === 'tpl') {
      const f = await pick('.pdf,application/pdf');
      if (!f) return;
      const bytes = new Uint8Array(await f.arrayBuffer());
      await P.checkTemplate(bytes);
      const lang = await P.needsLang(bytes) ? await askLang() : 'en';
      if (!lang) return;
      sheet = { bytes, lang };
      await setTemplate(sheet);
    }
    const r = await P.exportPdf(c, sheet.bytes, sheet.lang);
    download(r.bytes, slug(c.name) + '.pdf', 'application/pdf');
    toast(r.note || 'PDF créé.');
  } catch (e) {
    console.error(e);
    toast('Export impossible : ' + e.message);
  }
}

/* ---------- Actions ---------- */
const hpn = () => Math.max(0, Math.trunc(+$('#hpn').value) || 0);
const acts = {
  home: () => { location.hash = ''; },
  new: () => { const x = M.blank(); chars.push(x); persist(); open(x); },
  pregen: async () => {
    const P = await import('./pregens.js');
    const v = await ask('Personnages de niveau 1', `<p class="hint">Un par classe, selon les règles 2024. Vous recevez une copie à modifier librement.</p>
      <div class="picks">${P.PREGENS.map(p => `<button value="${p.cls}"><b>${p.cls}</b><small>${esc(p.species)}</small><span>${esc(p.pitch)}</span></button>`).join('')}</div>
      <details><summary>Licence des règles</summary><p>${esc(P.CREDIT)}</p></details>`, [['', 'Annuler']]);
    if (!v) return;
    const x = P.pregen(v);
    tab = 'combat';
    add([x]); open(x);
    toast(`${x.name} vous attend. Sa fiche est à vous.`);
  },
  install, import: doImport, export: doExport,
  backup: () => download(JSON.stringify({ characters: chars }, null, 1), 'fiches-dnd.json', 'application/json'),
  dup: b => {
    const x = structuredClone(chars.find(x => x.id === b.dataset.id));
    x.id = M.newId(); x.name = (x.name || 'Sans nom') + ' (copie)'; x.updated = Date.now();
    chars.push(x); persist(); home();
  },
  del: async b => {
    const x = chars.find(x => x.id === b.dataset.id);
    if (await ask(`Supprimer ${x.name || 'ce personnage'} ?`, '<p>La fiche sera effacée de cet appareil.</p>', [['y', 'Supprimer', 'main'], ['', 'Annuler']]) !== 'y') return;
    chars = chars.filter(y => y !== x); persist(); home();
  },
  prof: b => {
    const s = at(c, b.dataset.path), path = b.dataset.path;
    s.p = (s.p + 1) % (+b.dataset.max + 1);
    repaint('skills'); touch();
    $(`[data-path="${path}"]`).focus();
  },
  dmg: () => { M.damage(c, hpn()); repaint('combat'); touch(); },
  heal: () => { M.heal(c, hpn()); repaint('combat'); touch(); },
  rest: async () => {
    if (await ask('Prendre un repos long ?', '<p>PV, dés de vie et emplacements de sorts sont récupérés. Les PV temporaires disparaissent.</p>', [['y', 'Se reposer', 'main'], ['', 'Annuler']]) !== 'y') return;
    M.longRest(c); repaint('combat'); repaint('spells'); touch();
  },
  adde: () => { c.effects.push(M.blankEffect()); repaint('skills'); touch(); $(`[data-k="effects.${c.effects.length - 1}.name"]`).focus(); },
  dele: b => { c.effects.splice(+b.dataset.i, 1); repaint('skills'); touch(); },
  addw: () => { c.weapons.push(M.blankWeapon()); repaint('combat'); touch(); },
  delw: b => { c.weapons.splice(+b.dataset.i, 1); repaint('combat'); touch(); },
  adds: () => { c.spells.push(M.blankSpell()); repaint('spells'); touch(); },
  dels: b => { c.spells.splice(+b.dataset.i, 1); repaint('spells'); touch(); },
  sorts: () => { c.spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)); repaint('spells'); touch(); },
};

app.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]');
  if (t) {
    tab = t.dataset.tab;
    app.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === t));
    app.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.id === 'p-' + tab));
    t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return;
  }
  const b = e.target.closest('[data-act]');
  if (b) acts[b.dataset.act](b);
});
app.addEventListener('input', e => {
  const el = e.target, k = el.dataset.k;
  if (!k || !c) return;
  const old = at(c, k);
  if (typeof old === 'boolean') put(k, el.checked);
  else if (typeof old === 'number') {
    let n = Math.trunc(+el.value) || 0;
    if (el.min !== '') n = Math.max(+el.min, n);
    if (el.max !== '') n = Math.min(+el.max, n);
    put(k, n);
  } else put(k, el.value);
  touch();
});
app.addEventListener('change', e => {
  const el = e.target;
  if (!c) return;
  if (el.dataset.pip) {
    const i = +el.dataset.i;
    put(el.dataset.pip, el.checked ? i + 1 : i);
    app.querySelectorAll(`[data-pip="${el.dataset.pip}"]`).forEach(p => { p.checked = +p.dataset.i < at(c, el.dataset.pip); });
    touch();
  } else if (el.type === 'number' && el.dataset.k) {
    el.value = at(c, el.dataset.k);
    if (el.dataset.re) {
      c.slots.forEach(s => { s.spent = Math.min(s.spent, s.total); });
      repaint('spells'); persist();
    }
  }
});
addEventListener('hashchange', route);
// Un autre onglet a modifié les fiches : on recharge pour ne pas les écraser.
addEventListener('storage', () => { chars = loadAll(); route(); });

try { chars = loadAll(); route(); } catch (e) {
  app.innerHTML = `<main><h1>Données illisibles</h1><p>Les fiches enregistrées n’ont pas pu être lues (${esc(e.message)}). Rien n’a été modifié.</p></main>`;
}
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
