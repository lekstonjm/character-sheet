// Modèle de données d'un personnage (règles 2024) et calculs dérivés.
export const ABILITIES = {
  str: 'Force', dex: 'Dextérité', con: 'Constitution',
  int: 'Intelligence', wis: 'Sagesse', cha: 'Charisme',
};
export const SKILLS = {
  acrobatics: ['Acrobaties', 'dex'], arcana: ['Arcanes', 'int'], athletics: ['Athlétisme', 'str'],
  stealth: ['Discrétion', 'dex'], animalHandling: ['Dressage', 'wis'], sleightOfHand: ['Escamotage', 'dex'],
  history: ['Histoire', 'int'], intimidation: ['Intimidation', 'cha'], insight: ['Intuition', 'wis'],
  investigation: ['Investigation', 'int'], medicine: ['Médecine', 'wis'], nature: ['Nature', 'int'],
  perception: ['Perception', 'wis'], persuasion: ['Persuasion', 'cha'], religion: ['Religion', 'int'],
  performance: ['Représentation', 'cha'], survival: ['Survie', 'wis'], deception: ['Tromperie', 'cha'],
};
export const COINS = { cp: 'PC', sp: 'PA', ep: 'PE', gp: 'PO', pp: 'PP' };
export const ARMORS = { light: 'Légères', medium: 'Intermédiaires', heavy: 'Lourdes', shields: 'Boucliers' };

// Effets facultatifs (objet magique, malédiction...) qui modifient les jets.
export const EFFECT_KINDS = { item: 'Objet magique', curse: 'Malédiction', other: 'Autre effet' };
export const TARGETS = {
  skills: 'Toutes les compétences',
  ...Object.fromEntries(Object.entries(SKILLS).map(([k, s]) => ['skills.' + k, s[0]])),
  ...Object.fromEntries(['str', 'dex', 'int', 'wis', 'cha'].map(a => ['group.' + a, `Compétences (${ABILITIES[a]})`])),
  saves: 'Toutes les sauvegardes',
  ...Object.fromEntries(Object.entries(ABILITIES).map(([a, l]) => ['saves.' + a, `Sauvegarde (${l})`])),
  init: 'Initiative',
};

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const mapKeys = (o, f) => Object.fromEntries(Object.keys(o).map(k => [k, f(k)]));

export const blankWeapon = () => ({ name: '', atk: '', dmg: '', notes: '' });
export const blankEffect = () => ({ on: true, name: '', kind: 'item', target: 'skills', value: 0 });
export const blankSpell = () => ({ level: 0, name: '', time: '', range: '', c: false, r: false, m: false, notes: '' });

export const blank = () => ({
  id: newId(), updated: 0,
  name: '', cls: '', subclass: '', species: '', background: '', level: 1, xp: 0,
  ac: 10, shield: false, hp: 0, hpTemp: 0, hpMax: 0, hdSpent: 0, hdMax: '',
  deathOk: 0, deathKo: 0, inspiration: false,
  profBonus: 0, initBonus: 0, passiveBonus: 0, speed: '', size: '',
  abilities: mapKeys(ABILITIES, () => 10),
  saves: mapKeys(ABILITIES, () => ({ p: 0, b: 0 })),
  skills: mapKeys(SKILLS, () => ({ p: 0, b: 0 })),
  armor: mapKeys(ARMORS, () => false),
  effects: [],
  weaponProf: '', toolProf: '',
  weapons: [], features: '', traits: '', feats: '',
  spellAbility: '', spellDcBonus: 0, spellAtkBonus: 0,
  slots: Array.from({ length: 9 }, () => ({ total: 0, spent: 0 })),
  spells: [],
  appearance: '', backstory: '', alignment: '', languages: '', equipment: '',
  attuned: ['', '', ''].map(name => ({ name, on: false })),
  coins: mapKeys(COINS, () => 0),
});

// Ramène une donnée externe (JSON, PDF) à la forme exacte du modèle.
function conform(tpl, v) {
  if (Array.isArray(tpl)) return tpl.map((t, i) => conform(t, Array.isArray(v) ? v[i] : undefined));
  if (tpl && typeof tpl === 'object')
    return mapKeys(tpl, k => conform(tpl[k], v && typeof v === 'object' ? v[k] : undefined));
  if (typeof tpl === 'number') return v === '' || v == null || !Number.isFinite(+v) ? tpl : Math.trunc(+v);
  if (typeof tpl === 'boolean') return v === true;
  return v == null || typeof v === 'object' ? tpl : String(v);
}
const list = (tpl, v) => (Array.isArray(v) ? v : []).slice(0, 500).map(x => conform(tpl(), x));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Personnage illisible');
  const c = conform(blank(), raw);
  if (!/^[a-z0-9]+$/i.test(c.id)) c.id = newId();
  c.weapons = list(blankWeapon, raw.weapons);
  c.effects = list(blankEffect, raw.effects);
  c.effects.forEach(e => {
    if (!Object.hasOwn(EFFECT_KINDS, e.kind)) e.kind = 'other';
    if (!Object.hasOwn(TARGETS, e.target)) { e.target = 'skills'; e.on = false; }
  });
  c.spells = list(blankSpell, raw.spells);
  c.spells.forEach(s => { s.level = clamp(s.level, 0, 9); });
  c.level = clamp(c.level, 1, 20);
  c.deathOk = clamp(c.deathOk, 0, 3);
  c.deathKo = clamp(c.deathKo, 0, 3);
  Object.values(c.skills).forEach(s => { s.p = clamp(s.p, 0, 2); });
  Object.values(c.saves).forEach(s => { s.p = clamp(s.p, 0, 1); });
  c.slots.forEach(s => { s.total = clamp(s.total, 0, 9); s.spent = clamp(s.spent, 0, s.total); });
  if (!(c.spellAbility in ABILITIES)) c.spellAbility = '';
  return c;
}

export const sign = n => (n < 0 ? '−' + -n : '+' + n);
export const mod = (c, a) => Math.floor((c.abilities[a] - 10) / 2);
export const prof = c => 2 + Math.floor((clamp(c.level, 1, 20) - 1) / 4) + c.profBonus;
// Total des effets actifs sur « skills.x », « saves.x » ou « init ».
export function effect(c, path) {
  const [type, k] = path.split('.');
  const hit = [path, type, type === 'skills' && 'group.' + SKILLS[k][1]];
  return c.effects.reduce((n, e) => n + (e.on && hit.includes(e.target) ? e.value : 0), 0);
}
export const save = (c, a) => mod(c, a) + c.saves[a].p * prof(c) + c.saves[a].b + effect(c, 'saves.' + a);
export const skill = (c, k) => mod(c, SKILLS[k][1]) + c.skills[k].p * prof(c) + c.skills[k].b + effect(c, 'skills.' + k);
export const initiative = c => mod(c, 'dex') + c.initBonus + effect(c, 'init');
export const passive = c => 10 + skill(c, 'perception') + c.passiveBonus;
export const spellMod = c => (c.spellAbility ? mod(c, c.spellAbility) : 0);
export const spellDc = c => 8 + prof(c) + spellMod(c) + c.spellDcBonus;
export const spellAtk = c => prof(c) + spellMod(c) + c.spellAtkBonus;

// Les dégâts entament d'abord les PV temporaires.
export function damage(c, n) {
  const t = Math.min(c.hpTemp, n);
  c.hpTemp -= t;
  c.hp = Math.max(0, c.hp - (n - t));
}
export function heal(c, n) {
  if (n > 0 && c.hp === 0) c.deathOk = c.deathKo = 0;
  c.hp = Math.min(c.hpMax || Infinity, c.hp + n);
}
// Repos long 2024 : PV, tous les dés de vie et les emplacements reviennent.
export function longRest(c) {
  c.hp = c.hpMax; c.hpTemp = 0; c.hdSpent = 0; c.deathOk = c.deathKo = 0;
  c.slots.forEach(s => { s.spent = 0; });
}
