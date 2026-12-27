// Contrôle des personnages prêts à jouer face au SRD 5.2.1.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/model.js';
import { flat, unflat } from '../js/pdf.js';
import { PREGENS, pregen, recipe, CLASSES, BACKGROUNDS } from '../js/pregens.js';

// Compétences au choix, sorts mineurs et sorts préparés de niveau 1 par classe.
const K = s => s.split(' ');
const RULES = {
  Barbare: [2, K('athletics animalHandling intimidation nature perception survival'), 0, 0, 14, 13],
  Barde: [3, Object.keys(M.SKILLS), 2, 4, 9, 13],
  Clerc: [2, K('history insight medicine persuasion religion'), 3, 4, 10, 14],
  Druide: [2, K('arcana animalHandling insight medicine nature perception religion survival'), 2, 4, 10, 14],
  Ensorceleur: [2, K('arcana intimidation insight persuasion religion deception'), 4, 2, 8, 11],
  Guerrier: [2, K('acrobatics athletics animalHandling history insight intimidation perception persuasion survival'), 0, 0, 12, 17],
  Magicien: [2, K('arcana history insight investigation medicine nature religion'), 3, 4, 8, 11],
  Moine: [2, K('acrobatics athletics stealth history insight religion'), 0, 0, 10, 15],
  Occultiste: [2, K('arcana history intimidation investigation nature religion deception'), 2, 2, 9, 15],
  Paladin: [2, K('athletics intimidation insight medicine persuasion religion'), 0, 2, 12, 18],
  Rôdeur: [3, K('athletics stealth animalHandling insight investigation nature perception survival'), 0, 2, 12, 15],
  Roublard: [4, K('acrobatics athletics stealth sleightOfHand intimidation insight investigation perception persuasion deception'), 0, 0, 10, 14],
};
// En plus de la classe : [sorts mineurs, sorts] donnés par l'espèce ou une aptitude.
const BONUS = { Clerc: [1, 0], Druide: [2, 1], Magicien: [2, 0], Occultiste: [2, 1], Rôdeur: [1, 1] };

test('un personnage par classe', () => assert.deepEqual(PREGENS.map(p => p.cls).sort(), Object.keys(RULES).sort()));
for (const { cls } of PREGENS) test(cls, () => {
  const c = pregen(cls), h = recipe(cls), k = CLASSES[cls], bg = BACKGROUNDS[h.bg];
  const [n, allowed, cantrips, spells, hp, ac] = RULES[cls];
  assert.deepEqual([...k.base].sort((a, b) => b - a), [15, 14, 13, 12, 10, 8]);
  assert.ok(h.up.length === 2 && h.up[0] !== h.up[1] && h.up.every(a => bg.up.includes(a)));
  assert.equal(h.skills.length, n);
  assert.ok(h.skills.every(s => allowed.includes(s)));
  const all = [...h.skills, ...bg.skills, ...(h.extra || [])];
  assert.equal(new Set(all).size, all.length, 'maîtrise en double');
  assert.equal(Object.values(c.skills).filter(s => s.p).length, all.length);
  assert.deepEqual([c.level, c.hpMax, c.hp, c.ac], [1, hp, hp, ac]);
  const [bc, bs] = BONUS[cls] || [0, 0], init = h.initiate ? 1 : 0;
  assert.equal(c.spells.filter(s => s.level === 0).length, cantrips + bc + 2 * init);
  assert.equal(c.spells.filter(s => s.level === 1).length, spells + bs + init);
  assert.equal(new Set(c.spells.map(s => s.name)).size, c.spells.length, 'sort en double');
  assert.equal(!!h.initiate, ['Acolyte', 'Sage'].includes(h.bg));
  // La fiche passe telle quelle par le PDF : aucun caractère perdu, assez de lignes.
  assert.ok(c.weapons.length <= 6 && c.spells.length <= 30);
  const { id, updated, ...want } = c, { id: _, updated: __, ...got } = unflat(flat(c));
  assert.deepEqual(got, want);
  assert.notEqual(pregen(cls).id, c.id);
});
