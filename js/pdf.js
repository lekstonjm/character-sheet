// Import et export via la feuille officielle D&D 2024 (AcroForm).
import * as M from './model.js';
import { PAGE, layout } from './pdfmap.js';

const DATA = 'FichesDnd';   // copie JSON complète glissée dans nos exports
const PREFIX = 'fiche:';    // champs que nous ajoutons aux feuilles sans formulaire
const MIN_MATCH = 100;      // en dessous, ce n'est pas la feuille 2024

let lib;
async function pdfLib() {
  if (globalThis.PDFLib) return globalThis.PDFLib;
  lib ||= new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = new URL('../vendor/pdf-lib.min.js', import.meta.url);
    s.onload = () => ok(globalThis.PDFLib);
    s.onerror = () => { lib = null; s.remove(); ko(new Error('module PDF introuvable')); };
    document.head.append(s);
  });
  return lib;
}
async function load(bytes) {
  const L = await pdfLib();
  let doc;
  try { doc = await L.PDFDocument.load(bytes, { updateMetadata: false }); } catch (e) {
    throw new Error(/encrypt/i.test(e.message) ? 'ce PDF est protégé' : 'ce PDF est illisible');
  }
  return { L, doc };
}

/* ---------- Texte ---------- */
// Helvetica (WinAnsi) est la police du formulaire : tout autre caractère y est impossible.
const BAD = /[^\n\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/gu;
const clean = s => String(s).replace(/\r\n?/g, '\n').replace(/\u2212/g, '-').replace(/[\t\u202f\u2009]/g, ' ')
  .replace(BAD, ch => ch.normalize('NFD').replace(BAD, '') || '?');
const same = (a, b) => (typeof a === 'boolean' ? a === b : clean(a).trim() === clean(b).trim());
const sgn = n => (n < 0 ? '' : '+') + n;
const num = s => { const m = clean(s).replace(/([+-])\s+/g, '$1').match(/[+-]?\d+/); return m ? +m[0] : null; };

function wrap(text, font, size, width) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && font.widthOfTextAtSize(next, size) > width) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}
const MULTI = /^(features\.\d|traits|feats|weaponProf|appearance|backstory|languages|equipment)$/;
const CENTER = /^(level|xp|ac|hp|hpTemp|hpMax|hdMax|hdSpent|prof|init|speed|size|passive|mod\..*|score\..*|.*\.val|slots\..*|spellMod|spellDc|spellAtk|coins\..*|spells\.\d+\.level)$/;
const BIG = /^(level|ac|hp|prof|init|speed|size|passive|mod\..*|score\..*|spellMod|spellDc|spellAtk|coins\..*)$/;
const baseSize = key => (MULTI.test(key) ? 10 : BIG.test(key) ? 18 : key === 'name' ? 12 : 10);
const linesIn = (h, size) => Math.floor((h - 8) / (size * 1.2));

function fitSize(key, text, font, w, h) {
  let size = baseSize(key);
  if (MULTI.test(key)) {
    while (size > 4 && wrap(text, font, size, w - 8).length > linesIn(h, size)) size -= 0.5;
  } else {
    size = Math.min(size, h - 3);
    while (size > 4 && font.widthOfTextAtSize(text, size) > w - 5) size -= 0.5;
  }
  return size;
}
// Les aptitudes de classe occupent deux colonnes : on remplit la première, puis la seconde.
function splitFeatures(text, font, w, h) {
  let size = baseSize('features.0');
  while (size > 4 && wrap(text, font, size, w - 8).length > 2 * linesIn(h, size)) size -= 0.5;
  const cap = linesIn(h, size);
  let used = 0;
  const left = [], right = [];
  for (const para of text.split('\n')) {
    const lines = wrap(para, font, size, w - 8);
    if (right.length || used >= cap) right.push(para);
    else if (used + lines.length <= cap) { left.push(para); used += lines.length; } else {
      left.push(lines.slice(0, cap - used).join(' '));
      right.push(lines.slice(cap - used).join(' '));
    }
  }
  return [left.join('\n'), right.join('\n')];
}

/* ---------- Effets écrits en clair ---------- */
// Une ligne par effet, par exemple « [Objet magique] Cape elfique : Discrétion +2 ».
// Les objets vont dans l'équipement, le reste dans l'histoire et la personnalité.
const effectField = kind => (kind === 'item' ? 'equipment' : 'backstory');
const fold = s => clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const findKey = (labels, text) => Object.keys(labels).find(k => fold(labels[k]) === fold(text));
// La feuille affiche la valeur imposée : on garde la valeur d'origine à côté, pour la relire.
const baseNote = (c, e) => (e.on && e.target.startsWith('abilities.') ? ` (base ${c.abilities[e.target.slice(10)]})` : '');
const withEffects = (c, field) => [c[field], ...c.effects.filter(e => effectField(e.kind) === field).map(e =>
  `[${M.EFFECT_KINDS[e.kind]}] ${e.name.replace(/\s+/g, ' ').trim()} : ${M.TARGETS[e.target]} ${e.mode === 'set' ? '= ' + e.value + baseNote(c, e) : sgn(e.value)}${e.on ? '' : ' (inactif)'}`)]
  .filter(Boolean).join('\n');
function readEffects(text) {
  const effects = [], rest = [], bases = {};
  for (const line of clean(text).split('\n')) {
    const m = line.match(/^\s*\[([^\]]+)\]\s*(.*):\s*([^:]+?)\s*([+-]\s*\d+|=\s*[+-]?\d+)\s*(?:\(base (\d+)\)\s*)?(\(inactif\))?\s*$/i);
    const kind = m && findKey(M.EFFECT_KINDS, m[1]), target = m && findKey(M.TARGETS, m[3]);
    if (kind && target) {
      effects.push({ on: !m[6], name: m[2].trim(), kind, target, mode: m[4][0] === '=' ? 'set' : 'add', value: num(m[4]) });
      if (m[5]) bases[target] = +m[5];
    }
    else rest.push(line);
  }
  return { effects, bases, rest: rest.join('\n').trim() };
}

/* ---------- Personnage -> valeurs de la feuille ---------- */
const ABBR = {
  str: /^(str|for)/i, dex: /^dex/i, con: /^con/i, int: /^int/i, wis: /^(wis|sag)/i, cha: /^cha/i,
};
const BOXES = [4, 3, 3, 3, 3, 2, 2, 1, 1];
const WEAPONS = 6, SPELLS = 30;
const TEXTS = ['name', 'background', 'cls', 'species', 'subclass', 'speed', 'size', 'hdMax', 'traits', 'feats', 'weaponProf',
  'toolProf', 'appearance', 'backstory', 'alignment', 'languages', 'equipment'];
const NUMS = ['ac', 'hp', 'hpMax'];
const NUMS0 = ['xp', 'hpTemp', 'hdSpent'];      // zéro laissé vide sur la feuille
const spellUsed = s => !!(s.name || s.level || s.time || s.range || s.notes || s.c || s.r || s.m);

export function flat(c) {
  const v = {};
  for (const k of TEXTS) v[k] = c[k];
  for (const k of ['equipment', 'backstory']) v[k] = withEffects(c, k);
  for (const k of NUMS) v[k] = String(c[k]);
  for (const k of NUMS0) v[k] = c[k] ? String(c[k]) : '';
  v.level = String(c.level);
  v.shield = c.shield; v.inspiration = c.inspiration;
  v.prof = sgn(M.prof(c)); v.init = sgn(M.initiative(c)); v.passive = String(M.passive(c));
  for (const a in M.ABILITIES) {
    v['score.' + a] = String(M.score(c, a));
    v['mod.' + a] = sgn(M.mod(c, a));
    v[`saves.${a}.on`] = c.saves[a].p > 0;
    v[`saves.${a}.val`] = sgn(M.save(c, a));
  }
  for (const s in M.SKILLS) {
    v[`skills.${s}.on`] = c.skills[s].p > 0;
    v[`skills.${s}.val`] = sgn(M.skill(c, s));
  }
  for (let i = 0; i < 3; i++) {
    v['deathOk.' + i] = i < c.deathOk; v['deathKo.' + i] = i < c.deathKo;
    v[`attuned.${i}.on`] = c.attuned[i].on; v[`attuned.${i}.name`] = c.attuned[i].name;
  }
  for (const k in M.ARMORS) v['armor.' + k] = c.armor[k];
  for (const k in M.COINS) v['coins.' + k] = c.coins[k] ? String(c.coins[k]) : '';
  for (let i = 0; i < WEAPONS; i++) for (const k in M.blankWeapon()) v[`weapons.${i}.${k}`] = c.weapons[i]?.[k] ?? '';
  v['features.0'] = c.features; v['features.1'] = '';
  const caster = !!c.spellAbility;
  v.spellAbility = caster ? M.ABILITIES[c.spellAbility] : '';
  v.spellMod = caster ? sgn(M.spellMod(c)) : '';
  v.spellDc = caster ? String(M.spellDc(c)) : '';
  v.spellAtk = caster ? sgn(M.spellAtk(c)) : '';
  c.slots.forEach((s, i) => {
    v['slots.' + i] = s.total ? String(s.total) : '';
    for (let j = 0; j < BOXES[i]; j++) v[`spent.${i}.${j}`] = j < s.spent;
  });
  for (let i = 0; i < SPELLS; i++) {
    const s = c.spells[i] || M.blankSpell(), on = spellUsed(s);
    v[`spells.${i}.level`] = on ? String(s.level) : '';
    for (const k of ['name', 'time', 'range', 'notes']) v[`spells.${i}.${k}`] = s[k];
    for (const k of ['c', 'r', 'm']) v[`spells.${i}.${k}`] = s[k];
  }
  for (const k in v) if (typeof v[k] === 'string') v[k] = clean(v[k]);
  return v;
}

/* ---------- Valeurs de la feuille -> personnage ---------- */
// `base` est le personnage embarqué dans nos exports : seules les cases modifiées depuis sont relues.
export function unflat(v, base, printed) {
  const c = base ? structuredClone(base) : M.blank();
  const was = base ? (printed || flat(base)) : null;
  const changed = k => v[k] !== undefined && !(was && same(v[k], was[k] ?? ''));
  const setNum = (k, f) => { if (!changed(k)) return; const n = num(v[k]); if (n !== null) f(n); else if (was) f(0); };
  // Valeur calculée : une case vidée ne remet rien à zéro.
  const setCalc = (k, f) => { if (!changed(k)) return; const n = num(v[k]); if (n !== null) f(n); };

  for (const k of TEXTS) if (changed(k)) c[k] = clean(v[k]).trim();
  // À lire avant les jets : leurs valeurs imprimées comprennent déjà ces effets.
  const bases = {};
  const reread = ['equipment', 'backstory'].filter(changed);
  const before = c.effects.map(e => JSON.stringify(e));
  c.effects = c.effects.filter(e => !reread.includes(effectField(e.kind)));
  for (const k of reread) {
    const { effects, rest, bases: found } = readEffects(v[k]);
    Object.assign(bases, found);
    c[k] = rest;
    c.effects.push(...effects.map(e => ({ ...M.blankEffect(), ...e })));
  }
  // L'ordre compte (le dernier effet qui fixe une valeur l'emporte) : les effets connus gardent leur place.
  const rank = e => { const i = before.indexOf(JSON.stringify(e)); return i < 0 ? before.length : i; };
  if (reread.length) c.effects.sort((a, b) => rank(a) - rank(b));
  for (const k of [...NUMS, ...NUMS0]) setNum(k, n => { c[k] = n; });
  if (changed('level')) {
    const ns = clean(v.level).match(/\d+/g);          // « 5/3 » : niveaux de multiclassage
    if (ns) c.level = Math.min(20, Math.max(1, ns.reduce((a, b) => a + +b, 0)));
  }
  for (const k of ['shield', 'inspiration']) if (changed(k)) c[k] = v[k];
  for (const a in M.ABILITIES) {
    const score = num(v['score.' + a] ?? ''), md = num(v['mod.' + a] ?? '');
    // Beaucoup de joueurs échangent valeur et modificateur, ou n'écrivent que ce dernier.
    const path = 'abilities.' + a;
    if (M.forced(c, path) !== null) {      // la valeur lue est celle de l'effet
      if (!was && bases[path]) c.abilities[a] = bases[path];
    } else if (changed('score.' + a) || changed('mod.' + a)) {
      if (score !== null && md !== null && !was && Math.floor((md - 10) / 2) === score && Math.floor((score - 10) / 2) !== md) c.abilities[a] = md;
      else if (score !== null && (changed('score.' + a) || !was)) c.abilities[a] = score;
      else if (md !== null) c.abilities[a] = 10 + 2 * md;
      else continue;
      c.abilities[a] -= M.added(c, path);
    }
  }
  setCalc('prof', n => { c.profBonus = 0; c.profBonus = n - M.prof(c); });
  setCalc('init', n => { if (M.forced(c, 'init') !== null) return; c.initBonus = 0; c.initBonus = n - M.initiative(c); });
  const trained = (path, o, a, max) => {
    if (!changed(path + '.on') && !changed(path + '.val')) return;
    const on = v[path + '.on'] ?? o.p > 0, n = num(v[path + '.val'] ?? ''), m = M.mod(c, a) + M.added(c, path), pb = M.prof(c);
    o.p = on ? 1 : 0;
    if (M.forced(c, path) !== null) return;
    if (on && max === 2 && n === m + 2 * pb) o.p = 2;
    // Case cochée après coup sans retoucher la valeur : elle est simplement recalculée.
    if (was && !changed(path + '.val')) return;
    o.b = n === null ? 0 : n - m - o.p * pb;
  };
  for (const a in M.ABILITIES) trained('saves.' + a, c.saves[a], a, 1);
  for (const s in M.SKILLS) trained('skills.' + s, c.skills[s], M.SKILLS[s][1], 2);
  setCalc('passive', n => { c.passiveBonus = 0; c.passiveBonus = n - M.passive(c); });

  const count = (k, n) => Array.from({ length: n }, (_, j) => v[`${k}.${j}`]).filter(Boolean).length;
  const anyOf = (k, n) => Array.from({ length: n }, (_, j) => `${k}.${j}`).some(changed);
  for (const k of ['deathOk', 'deathKo']) if (anyOf(k, 3)) c[k] = count(k, 3);
  c.attuned.forEach((o, i) => {
    if (changed(`attuned.${i}.on`)) o.on = v[`attuned.${i}.on`];
    if (changed(`attuned.${i}.name`)) o.name = clean(v[`attuned.${i}.name`]).trim();
  });
  for (const k in M.ARMORS) if (changed('armor.' + k)) c.armor[k] = v['armor.' + k];
  for (const k in M.COINS) setNum('coins.' + k, n => { c.coins[k] = n; });
  if (changed('features.0') || changed('features.1'))
    c.features = [v['features.0'], v['features.1']].map(t => clean(t ?? '').trim()).filter(Boolean).join('\n');

  for (let i = 0; i < WEAPONS; i++) for (const k in M.blankWeapon()) if (changed(`weapons.${i}.${k}`)) {
    if (!was && !v[`weapons.${i}.${k}`]) continue;
    while (c.weapons.length <= i) c.weapons.push(M.blankWeapon());
    c.weapons[i][k] = clean(v[`weapons.${i}.${k}`]).trim();
  }
  c.weapons = c.weapons.filter(w => Object.values(w).some(Boolean));

  if (changed('spellAbility')) c.spellAbility = Object.keys(ABBR).find(a => ABBR[a].test(clean(v.spellAbility).trim().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) || '';
  setCalc('spellDc', n => { c.spellDcBonus = 0; c.spellDcBonus = n - M.spellDc(c); });
  setCalc('spellAtk', n => { c.spellAtkBonus = 0; c.spellAtkBonus = n - M.spellAtk(c); });
  c.slots.forEach((s, i) => {
    setNum('slots.' + i, n => { s.total = n; });
    if (anyOf('spent.' + i, BOXES[i])) s.spent = count('spent.' + i, BOXES[i]);
  });
  for (let i = 0; i < SPELLS; i++) for (const k in M.blankSpell()) {
    const key = `spells.${i}.${k}`;
    if (!changed(key) || (!was && !v[key])) continue;
    while (c.spells.length <= i) c.spells.push(M.blankSpell());
    c.spells[i][k] = typeof v[key] === 'boolean' ? v[key] : k === 'level' ? Math.max(0, num(v[key]) ?? 0) : clean(v[key]).trim();
  }
  c.spells = c.spells.filter(spellUsed);
  return M.normalize(c);
}

/* ---------- Correspondance champs <-> emplacements ---------- */
function matchFields(L, doc, lang) {
  const pages = doc.getPages(), pageOf = new Map();
  pages.forEach((p, i) => {
    const an = p.node.Annots();
    if (an) for (let j = 0; j < an.size(); j++) pageOf.set(an.lookup(j), i);
  });
  const slots = layout(lang).map(([key, t, p, x, y, w, h]) => ({ key, t, p, x: x + w / 2, y: y + h / 2 }));
  const byKey = new Map(slots.map(s => [s.key, s]));
  const best = new Map();
  for (const f of doc.getForm().getFields()) {
    const t = f instanceof L.PDFTextField ? 't' : f instanceof L.PDFCheckBox ? 'c' : null;
    const w = t && f.acroField.getWidgets()[0];
    if (!w) continue;
    const r = w.getRectangle();
    if (f.getName().startsWith(PREFIX)) {
      const key = f.getName().slice(PREFIX.length).replace(/:/g, '.');
      if (byKey.get(key)?.t === t) best.set(key, { f, r, d: 0 });
      continue;
    }
    const p = pageOf.get(w.dict);
    if (p === undefined) continue;
    const box = pages[p].getMediaBox();
    const x = (r.x + r.width / 2 - box.x) * PAGE[0] / box.width, y = (r.y + r.height / 2 - box.y) * PAGE[1] / box.height;
    let near = null, d = 9;
    for (const s of slots) if (s.t === t && s.p === p) {
      const e = Math.hypot(s.x - x, s.y - y);
      if (e < d) { near = s.key; d = e; }
    }
    if (near && !(best.get(near)?.d <= d)) best.set(near, { f, r, d });
  }
  return best;
}
const isOurs = doc => doc.getForm().getFields().some(f => f.getName().startsWith(PREFIX));
const isOfficial = doc => doc.getForm().getFields().some(f => /^Text1$/.test(f.getName()));
// Seule la feuille anglaise officielle a des champs ; sinon il faut connaître la langue.
export async function needsLang(bytes, importing) {
  const { doc } = await load(bytes);
  if (importing && !doc.getForm().getFields().length) return false;   // importPdf expliquera le refus
  return !isOurs(doc) && !isOfficial(doc);
}

function addFields(L, doc, lang) {
  const form = doc.getForm(), pages = doc.getPages();
  const none = { backgroundColor: undefined, borderColor: undefined, borderWidth: 0 };
  for (const [key, t, p, x, y, w, h] of layout(lang)) {
    const box = pages[p].getMediaBox(), kx = box.width / PAGE[0], ky = box.height / PAGE[1];
    const at = { x: box.x + x * kx, y: box.y + y * ky, width: w * kx, height: h * ky, ...none };
    const name = PREFIX + key.replace(/\./g, ':');   // le point est un séparateur de hiérarchie
    if (t === 'c') { form.createCheckBox(name).addToPage(pages[p], at); continue; }
    const f = form.createTextField(name);
    if (MULTI.test(key)) f.enableMultiline();
    if (CENTER.test(key)) f.setAlignment(L.TextAlignment.Center);
    f.addToPage(pages[p], at);
  }
}

// La feuille dessine déjà ronds et losanges : une case cochée se contente de les remplir.
const mark = (L, round) => (_, widget) => {
  const { width: w, height: h } = widget.getRectangle(), x = w / 2, y = h / 2, r = Math.min(w, h) * (round ? 0.36 : 0.44);
  const k = round ? r * 0.5523 : 0, n = L.PDFNumber.of, op = (name, ...a) => L.PDFOperator.of(name, a.map(v => n(v)));
  const O = L.PDFOperatorNames;
  const curve = (...a) => op(O.AppendBezierCurve, ...a);
  const on = [op(O.PushGraphicsState), op(O.NonStrokingColorGray, 0), op(O.MoveTo, x + r, y),
    ...(round ? [curve(x + r, y + k, x + k, y + r, x, y + r), curve(x - k, y + r, x - r, y + k, x - r, y),
      curve(x - r, y - k, x - k, y - r, x, y - r), curve(x + k, y - r, x + r, y - k, x + r, y)]
      : [op(O.LineTo, x, y + r), op(O.LineTo, x - r, y), op(O.LineTo, x, y - r)]),
    op(O.ClosePath), op(O.FillNonZero), op(O.PopGraphicsState)];
  return { normal: { on, off: [] } };
};

/* ---------- API ---------- */
export async function checkTemplate(bytes) {
  const { L, doc } = await load(bytes);
  if (doc.getPageCount() < 2) throw new Error('la feuille officielle 2024 compte deux pages');
  if (doc.getForm().getFields().length) {
    if (matchFields(L, doc, 'en').size < MIN_MATCH) throw new Error('ce PDF n’est pas la feuille officielle 2024');
    return;
  }
  const { width, height } = doc.getPage(0).getMediaBox();
  if (Math.abs(width / height - PAGE[0] / PAGE[1]) > 0.02) throw new Error('ce PDF n’a pas le format de la feuille officielle 2024');
}

export async function exportPdf(c, bytes, lang) {
  const { L, doc } = await load(bytes);
  if (!doc.getForm().getFields().length) addFields(L, doc, lang);
  const font = await doc.embedFont(L.StandardFonts.Helvetica);
  const map = matchFields(L, doc, lang);
  if (map.size < MIN_MATCH) throw new Error('ce PDF n’est pas la feuille officielle 2024');
  const v = flat(c);
  const col = map.get('features.0')?.r;
  if (col && map.has('features.1')) [v['features.0'], v['features.1']] = splitFeatures(v['features.0'], font, col.width, col.height);
  let tight = false;
  for (const [key, { f, r }] of map) {
    const val = v[key];
    if (typeof val === 'boolean') { if (val) f.check(); else f.uncheck(); f.updateAppearances(mark(L, /\.on$/.test(key) && !key.startsWith('attuned'))); continue; }
    const text = MULTI.test(key) ? val : val.replace(/\n/g, ' ');
    v[key] = text;
    const size = fitSize(key, text, font, r.width, r.height);
    if (text && size < 5.5) tight = true;
    f.setText(text);
    f.setFontSize(size);
    f.updateAppearances(font);
  }
  doc.catalog.set(L.PDFName.of(DATA), L.PDFHexString.fromText(JSON.stringify({ char: c, printed: v })));
  doc.setTitle(c.name || 'Personnage');
  const out = await doc.save({ updateFieldAppearances: false });
  const more = c.weapons.length > WEAPONS || c.spells.length > SPELLS;
  return {
    bytes: out,
    note: more ? `PDF créé. La feuille n’a que ${WEAPONS} lignes d’armes et ${SPELLS} de sorts : le reste n’y figure pas.`
      : tight ? 'PDF créé. Certains textes sont très longs : ils peuvent être minuscules ou coupés.' : '',
  };
}

export async function importPdf(bytes, lang) {
  const { L, doc } = await load(bytes);
  if (!doc.getForm().getFields().length) throw new Error('ce PDF n’a aucun champ à lire. Il faut une feuille remplissable, pas un scan ni une impression');
  const map = matchFields(L, doc, lang);
  if (map.size < MIN_MATCH) throw new Error('ce PDF n’est pas la feuille officielle 2024');
  let base = null, printed = null;
  try {
    const raw = doc.catalog.lookup(L.PDFName.of(DATA));
    if (raw) {
      const j = JSON.parse(raw.decodeText());
      base = M.normalize(j.char); printed = j.printed;
    }
  } catch { base = printed = null; }   // copie abîmée : on se contente des champs
  const v = {};
  for (const [key, { f }] of map) v[key] = f instanceof L.PDFCheckBox ? f.isChecked() : f.getText() || '';
  return { char: unflat(v, base, printed), note: base ? '' : 'Personnage importé. Vérifiez les valeurs, surtout les bonus.' };
}
