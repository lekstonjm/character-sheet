// Pour tester aussi l'aller-retour PDF : FEUILLES="en.pdf:en,fr.pdf:fr" npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import * as M from '../js/model.js';
import { flat, unflat, exportPdf, importPdf, checkTemplate } from '../js/pdf.js';
import { LAYOUT, layout } from '../js/pdfmap.js';

const lib = { exports: {} };
new Function('module', 'exports', readFileSync(new URL('../vendor/pdf-lib.min.js', import.meta.url), 'utf8'))(lib, lib.exports);
const L = globalThis.PDFLib = lib.exports;

export function hero() {
  const c = M.blank();
  Object.assign(c, {
    name: 'Élowen Brisefeuille', cls: 'Rôdeuse', subclass: 'Chasseuse', species: 'Elfe', background: 'Guide', level: 9, xp: 48000,
    ac: 16, shield: true, hp: 41, hpTemp: 5, hpMax: 76, hdSpent: 2, hdMax: '9d10', deathOk: 1, deathKo: 2, inspiration: true,
    initBonus: 2, speed: '10,5 m', size: 'M', weaponProf: 'Armes courantes et de guerre', toolProf: 'Flûte',
    features: Array.from({ length: 14 }, (_, i) => `Aptitude ${i + 1} : ` + 'texte descriptif assez long pour la colonne. '.repeat(1 + i % 3)).join('\n').trim(),
    traits: 'Vision dans le noir\nAscendance féerique', feats: 'Archerie\nVigilant', spellAbility: 'wis', spellDcBonus: 1,
    appearance: 'Cheveux cendrés', backstory: 'Née dans la forêt.', alignment: 'Neutre bon', languages: 'Commun, elfique', equipment: 'Corde\nTorches',
  });
  Object.assign(c.abilities, { str: 8, dex: 18, con: 14, int: 12, wis: 16, cha: 9 });
  c.saves.str.p = c.saves.dex.p = 1; c.saves.wis.b = 1;
  c.skills.stealth.p = 2; c.skills.perception.p = 1; c.skills.deception.b = 3; c.skills.persuasion.p = 1;
  c.armor.light = c.armor.medium = c.armor.shields = true;
  c.weapons = [{ name: 'Arc long +1', atk: '+9', dmg: '1d8+5 perforants', notes: 'Portée 45/180 m' }, { name: 'Dague', atk: '+8', dmg: '1d4+4', notes: '' }];
  c.slots[0] = { total: 4, spent: 3 }; c.slots[1] = { total: 3, spent: 1 }; c.slots[2] = { total: 2, spent: 0 };
  c.spells = [{ level: 0, name: 'Assistance', time: 'Action', range: 'Contact', c: true, r: false, m: false, notes: '' },
    { level: 1, name: 'Marque du chasseur', time: 'Bonus', range: '27 m', c: true, r: false, m: false, notes: '+1d6 force' },
    { level: 2, name: 'Passage sans trace', time: 'Action', range: 'Soi', c: true, r: false, m: true, notes: '' }];
  c.effects = [{ on: true, name: 'Cape : elfique', kind: 'item', target: 'skills.stealth', mode: 'add', value: 2 },
    { on: false, name: 'Pierre de chance', kind: 'item', target: 'skills', mode: 'add', value: 1 },
    { on: true, name: 'Œil maudit', kind: 'curse', target: 'group.wis', mode: 'add', value: -2 }, { on: true, name: '', kind: 'other', target: 'init', mode: 'add', value: 1 }];
  c.attuned[1] = { name: 'Cape elfique', on: true };
  Object.assign(c.coins, { gp: 137, sp: 12 });
  return M.normalize(c);
}
const bare = ({ id, updated, ...c }) => c;

test('calculs 2024', () => {
  const c = hero();
  assert.equal(M.prof(c), 4);
  assert.equal(M.skill(c, 'stealth'), 14);
  assert.equal(M.passive(c), 15);
  assert.equal(M.spellDc(c), 16);
  M.damage(c, 10); assert.deepEqual([c.hpTemp, c.hp], [0, 36]);
  M.heal(c, 999); assert.equal(c.hp, 76);
  M.longRest(c); assert.equal(c.slots[0].spent, 0);
});
test('chaque emplacement a une valeur, dans les deux langues', () => {
  const v = flat(hero());
  for (const lang of ['en', 'fr']) {
    const keys = layout(lang).map(s => s[0]);
    assert.equal(new Set(keys).size, LAYOUT.length);
    assert.deepEqual(keys.slice().sort(), Object.keys(v).sort());
  }
});
test('relecture sans données embarquées', () => {
  assert.deepEqual(bare(unflat(flat(hero()))), bare(hero()));
});
test('une feuille vide donne un personnage vide', () => {
  const v = Object.fromEntries(LAYOUT.map(([k, t]) => [k, t === 't' ? '' : false]));
  assert.deepEqual(bare(unflat(v)), bare(M.blank()));
});
test('effets : cumul, et lecture de ce qui est écrit dans le PDF', () => {
  const c = hero(), v = flat(c);
  assert.match(v.equipment, /^Corde\nTorches\n\[Objet magique\] Cape : elfique : Discrétion \+2\n.*\+1 \(inactif\)$/);
  assert.equal(M.added(c, 'skills.insight'), -2);
  assert.equal(M.initiative(c), 7);
  // Ligne ajoutée et ligne retirée à la main dans un lecteur PDF.
  v.equipment = 'Corde\n[objet magique] Gants :  escamotage + 5\n[Note] prix : environ +5';
  const d = unflat(v, c, flat(c));
  assert.equal(d.equipment, 'Corde\n[Note] prix : environ +5');
  assert.deepEqual(d.effects.map(e => e.name), ['Œil maudit', '', 'Gants']);
  assert.equal(M.skill(d, 'sleightOfHand'), 9);
  assert.equal(M.skill(d, 'stealth'), 12);
  // Une malédiction notée dans l'équipement n'est pas perdue si les deux champs changent.
  v.equipment = '[Malédiction] Anneau : Toutes les sauvegardes -1'; v.backstory = 'Rien';
  assert.deepEqual(unflat(v, c, flat(c)).effects.map(e => e.name), ['Anneau']);
  // Les anciennes fiches n'ont pas d'effets.
  const { effects, ...old } = c;
  assert.deepEqual(M.normalize(old).effects, []);
});
test('effets : valeur fixée ou cumulée', () => {
  const c = hero();
  c.abilities.int = 12;
  const fx = (target, mode, value, on = true) => ({ on, name: 'x' + value, kind: 'item', target, mode, value });
  const arcana = M.skill(c, 'arcana');
  c.effects = [fx('abilities.int', 'add', 2), fx('abilities.int', 'add', 4)];
  assert.equal(M.score(c, 'int'), 18);
  c.effects.push(fx('abilities.int', 'set', 21), fx('abilities.int', 'set', 19), fx('abilities.int', 'set', 25, false));
  assert.equal(M.score(c, 'int'), 19);
  assert.equal(M.mod(c, 'int'), 4);
  assert.equal(M.skill(c, 'arcana'), arcana + 3);
  assert.equal(c.abilities.int, 12);
  assert.deepEqual(c.effects.map(e => M.masked(c, e)), [true, true, true, false, false]);
  // Compétence : le cumul général ne touche pas celle qui est fixée.
  c.effects.push(fx('skills', 'add', 1), fx('skills.arcana', 'set', 3));
  assert.equal(M.skill(c, 'arcana'), 3);
  assert.equal(M.skill(c, 'history'), 5);
  assert.equal(M.masked(c, c.effects[5]), false);
  assert.equal(M.normalize({ effects: [{ mode: 'x' }] }).effects[0].mode, 'add');

  // PDF : la valeur imposée est affichée, celle d'origine est retrouvée.
  const v = flat(c);
  assert.equal(v['score.int'], '19'); assert.equal(v['mod.int'], '+4');
  assert.match(v.equipment, /Intelligence = 19 \(base 12\)/);
  const d = unflat(v);
  assert.equal(d.abilities.int, 12);
  assert.deepEqual(d.effects, c.effects);
  assert.equal(M.skill(d, 'history'), 5);
  // Bandeau retiré à la main dans le PDF : la valeur d'origine revient.
  const w = { ...v, equipment: 'Corde' };
  assert.equal(M.score(unflat(w, c, v), 'int'), 12);
  // Modifier l'équipement dans le PDF ne change pas l'effet qui l'emporte.
  c.effects = [fx('abilities.int', 'set', 19), { ...fx('abilities.int', 'set', 6), kind: 'curse' }];
  const u = flat(c);
  assert.equal(M.score(unflat({ ...u, equipment: 'Lanterne\n' + u.equipment }, c, u), 'int'), 6);
  // Effet cumulé seul : on retrouve aussi la base.
  c.effects = [fx('abilities.con', 'add', 2)];
  assert.equal(unflat(flat(c)).abilities.con, 14);
});
test('données externes hostiles', () => {
  const c = M.normalize({ id: '"><img>', name: { a: 1 }, level: 99, spells: 'x', slots: [{ total: -4 }], weapons: [null] });
  assert.match(c.id, /^[a-z0-9]+$/); assert.equal(c.level, 20); assert.equal(c.weapons.length, 1);
  assert.throws(() => M.normalize(null));
});
for (const item of (process.env.FEUILLES || '').split(',').filter(Boolean)) {
  const i = item.lastIndexOf(':'), file = item.slice(0, i), lang = item.slice(i + 1);
  test('aller-retour ' + file, async () => {
    const tpl = readFileSync(file), c = hero();
    c.name += ' 🐉 ł';
    await checkTemplate(tpl);
    const { bytes } = await exportPdf(c, tpl, lang);
    if (process.env.SORTIE) writeFileSync(`${process.env.SORTIE}/export-${file.split('/').pop()}`, bytes);
    assert.deepEqual((await importPdf(bytes, lang)).char, c);

    // Le joueur modifie ensuite la feuille dans son lecteur PDF.
    const doc = await L.PDFDocument.load(bytes);
    const f = doc.getForm().getFields().find(f => f instanceof L.PDFTextField && f.getText() === '41');
    f.setText('30');
    const edited = await importPdf(await doc.save(), lang);
    assert.deepEqual(edited.char, { ...c, hp: 30 });

    // Un lecteur a supprimé la copie embarquée : les champs suffisent.
    doc.catalog.delete(L.PDFName.of('FichesDnd'));
    const plain = (await importPdf(await doc.save(), lang)).char;
    const want = { ...bare(c), hp: 30, name: plain.name, features: plain.features };
    assert.deepEqual(bare(plain), want);
    assert.equal(plain.features.replace(/\s+/g, ' '), c.features.replace(/\s+/g, ' '));
    assert.match(plain.name, /^Élowen Brisefeuille \?/);
  });
}
