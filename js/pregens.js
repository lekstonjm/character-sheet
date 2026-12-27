// Personnages prêts à jouer de niveau 1, un par classe, selon le SRD 5.2.1 (règles 2024).
import * as M from './model.js';

// Mention exigée par la licence CC-BY-4.0.
export const CREDIT = 'Cette œuvre inclut du matériel issu du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the Coast LLC, disponible à l’adresse https://www.dndbeyond.com/srd. Le SRD 5.2.1 est régi par la Licence Creative Commons Attribution 4.0 International, disponible à l’adresse https://creativecommons.org/licenses/by/4.0/legalcode.';

// Valeurs standard conseillées par classe : For, Dex, Con, Int, Sag, Cha.
// skills et saves : maîtrises de classe. gold : or de l'équipement A.
export const CLASSES = {
  Barbare: { die: 12, base: [15, 13, 14, 10, 12, 8], saves: ['str', 'con'], armor: ['light', 'medium', 'shields'], weapons: 'Armes courantes et de guerre', gold: 15 },
  Barde: { die: 8, base: [8, 14, 12, 13, 10, 15], saves: ['dex', 'cha'], armor: ['light'], weapons: 'Armes courantes', cast: 'cha', slots: 2, gold: 19 },
  Clerc: { die: 8, base: [14, 8, 13, 10, 15, 12], saves: ['wis', 'cha'], armor: ['light', 'medium', 'shields'], weapons: 'Armes courantes', cast: 'wis', slots: 2, gold: 7 },
  Druide: { die: 8, base: [8, 12, 14, 13, 15, 10], saves: ['int', 'wis'], armor: ['light', 'shields'], weapons: 'Armes courantes', cast: 'wis', slots: 2, gold: 9 },
  Ensorceleur: { die: 6, base: [10, 13, 14, 8, 12, 15], saves: ['con', 'cha'], armor: [], weapons: 'Armes courantes', cast: 'cha', slots: 2, gold: 28 },
  Guerrier: { die: 10, base: [15, 14, 13, 8, 10, 12], saves: ['str', 'con'], armor: ['light', 'medium', 'heavy', 'shields'], weapons: 'Armes courantes et de guerre', gold: 4 },
  Magicien: { die: 6, base: [8, 12, 13, 15, 14, 10], saves: ['int', 'wis'], armor: [], weapons: 'Armes courantes', cast: 'int', slots: 2, gold: 5 },
  Moine: { die: 8, base: [12, 15, 13, 10, 14, 8], saves: ['str', 'dex'], armor: [], weapons: 'Armes courantes, armes de guerre légères', gold: 11 },
  Occultiste: { die: 8, base: [8, 14, 13, 12, 10, 15], saves: ['wis', 'cha'], armor: ['light'], weapons: 'Armes courantes', cast: 'cha', slots: 1, gold: 15 },
  Paladin: { die: 10, base: [15, 10, 13, 8, 12, 14], saves: ['wis', 'cha'], armor: ['light', 'medium', 'heavy', 'shields'], weapons: 'Armes courantes et de guerre', cast: 'cha', slots: 2, gold: 9 },
  Rôdeur: { die: 10, base: [12, 15, 13, 8, 14, 10], saves: ['str', 'dex'], armor: ['light', 'medium', 'shields'], weapons: 'Armes courantes et de guerre', cast: 'wis', slots: 2, gold: 7 },
  Roublard: { die: 8, base: [12, 15, 13, 14, 10, 8], saves: ['dex', 'int'], armor: ['light'], weapons: 'Armes courantes, armes de guerre à finesse ou légères', gold: 8 },
};

export const BACKGROUNDS = {
  Acolyte: { up: ['int', 'wis', 'cha'], skills: ['insight', 'religion'], tool: 'Matériel de calligraphe', gold: 8,
    gear: 'Matériel de calligraphe, livre de prières, symbole sacré, parchemin (10 feuilles), robe' },
  Criminel: { up: ['dex', 'con', 'int'], skills: ['stealth', 'sleightOfHand'], tool: 'Outils de voleur', gold: 16,
    gear: '2 dagues, outils de voleur, 2 bourses, pied-de-biche, tenue de voyage' },
  Sage: { up: ['con', 'int', 'wis'], skills: ['arcana', 'history'], tool: 'Matériel de calligraphe', gold: 8,
    gear: 'Bâton de combat, matériel de calligraphe, livre d’histoire, parchemin (8 feuilles), robe' },
  Soldat: { up: ['str', 'dex', 'con'], skills: ['athletics', 'intimidation'], tool: 'Boîte de jeux (dés)', gold: 14,
    gear: 'Arc court, 20 flèches, carquois, lance, boîte de jeux (dés), trousse de soins, tenue de voyage' },
};
const VIGILANT = 'Vigilant : le bonus de maîtrise s’ajoute à l’initiative (à relever quand il augmente). Vous pouvez échanger votre initiative avec un allié volontaire.';
const SAUVAGERIE = 'Sauvagerie martiale : une fois par tour, quand vous touchez avec une arme, lancez deux fois ses dés de dégâts et gardez le résultat de votre choix.';
const initie = (liste, mineurs, sort) => `Initié à la magie (${liste}) : ${mineurs}, plus ${sort}, lançable une fois par Repos long sans emplacement.`;

const NOIR = 'Vision dans le noir (18 m).', NOIR2 = 'Vision dans le noir (36 m).';
export const SPECIES = {
  Drakéide: { size: 'M', speed: '9 m' }, 'Elfe sylvestre': { size: 'M', speed: '10,5 m' }, 'Gnome des roches': { size: 'P', speed: '9 m' },
  Goliath: { size: 'M', speed: '10,5 m' }, Halfelin: { size: 'P', speed: '9 m' }, Humain: { size: 'M', speed: '9 m' },
  Nain: { size: 'M', speed: '9 m', hp: 1 }, Orc: { size: 'M', speed: '9 m' }, Tieffelin: { size: 'M', speed: '9 m' },
};
const drakeide = (dragon, type) => `Ascendance draconique : ${dragon}. Résistance aux dégâts de ${type}.
Souffle (2 par Repos long) : à la place d’une attaque, Cône de 4,50 m ou Ligne de 9 m. JS Dex (DD 12), 1d10 dégâts de ${type}, moitié si réussi.
${NOIR}`;
const ELFE = `Lignage sylvestre : Vitesse 10,50 m, sort mineur druidisme.
Ascendance féerique : Avantage aux JS contre l’état Charmé.
Sens aiguisés : maîtrise de Survie.
Transe : Repos long en 4 heures, la magie ne peut pas vous endormir.
${NOIR}`;
const HUMAIN = 'Compétent : une maîtrise de compétence en plus.\nIngénieux : Inspiration héroïque après chaque Repos long.\nPolyvalent : un don d’origines en plus.';

// Sorts : [niveau, incantation, portée, CRM, notes].
export const SPELLS = {
  'Amitié avec les animaux': [1, 'Action', '9 m', 'm', 'JS Sag, Bête Charmée 24 h'],
  'Armure du mage': [1, 'Action', 'Contact', 'm', 'CA 13 + Dex, 8 h'],
  Assistance: [0, 'Action', 'Contact', 'c', '+1d4 à une compétence'],
  Bénédiction: [1, 'Action', '9 m', 'cm', '3 cibles, +1d4 attaques et JS'],
  Bouclier: [1, 'Réaction', 'Soi', '', '+5 CA, 1 round'],
  'Bouclier de la foi': [1, 'Bonus', '18 m', 'cm', '+2 à la CA, 10 min'],
  'Charme-personne': [1, 'Action', '9 m', '', 'JS Sag, Charmé 1 h'],
  'Châtiment de fournaise': [1, 'Bonus', 'Soi', '', '+1d6 feu par tour, JS Con'],
  'Communication avec les animaux': [1, 'Action', 'Soi', 'r', '10 min'],
  'Couleurs dansantes': [1, 'Action', 'Soi', 'm', 'Cône 4,5 m, JS Con'],
  'Crosse des druides': [0, 'Bonus', 'Soi', 'm', 'Bâton : 1d8 + Sag'],
  'Décharge occulte': [0, 'Action', '36 m', '', '1d10 force'],
  'Détection de la magie': [1, 'Action', 'Soi', 'cr', 'Rayon 9 m, 10 min'],
  Druidisme: [0, 'Action', '9 m', '', 'Petits effets naturels'],
  'Éruption ensorcelée': [0, 'Action', '36 m', '', '1d8, type au choix'],
  'Flamme sacrée': [0, 'Action', '18 m', '', 'JS Dex, 1d8 radiants'],
  Flammes: [0, 'Bonus', 'Soi', '', 'Lumière, 1d8 feu à 18 m'],
  'Frappe piégeuse': [1, 'Bonus', 'Soi', 'c', 'JS For, Entravé, 1d6 par tour'],
  Héroïsme: [1, 'Action', 'Contact', 'c', 'PV temp. par tour, 1 min'],
  'Illusion mineure': [0, 'Action', '9 m', 'm', 'Son ou image, 1 min'],
  Lumière: [0, 'Action', 'Contact', 'm', 'Rayon 6 m, 1 h'],
  'Lumières dansantes': [0, 'Action', '36 m', 'cm', '4 lueurs, 1 min'],
  'Lueurs féeriques': [1, 'Action', '18 m', 'c', 'JS Dex, Avantage'],
  'Main du mage': [0, 'Action', '9 m', '', 'Manipule un objet, 1 min'],
  'Mains brûlantes': [1, 'Action', 'Soi', '', '4,5 m, JS Dex, 3d6 feu'],
  Maléfice: [1, 'Bonus', '27 m', 'cm', '+1d6 par attaque, 1 h'],
  'Marque du chasseur': [1, 'Bonus', '27 m', 'c', '+1d6 par attaque, 1 h'],
  'Moquerie cruelle': [0, 'Action', '18 m', '', 'JS Sag, 1d6, Désavantage'],
  'Mot de guérison': [1, 'Bonus', '18 m', '', 'Rend 2d4 + mod. PV'],
  'Murmures dissonants': [1, 'Action', '18 m', '', 'JS Sag, 3d6, fuite'],
  'Poigne électrique': [0, 'Action', 'Contact', '', '1d8 foudre'],
  'Poussière d’étoile': [0, 'Action', '18 m', '', '1d8 radiants, éclaire la cible'],
  Prestidigitation: [0, 'Action', '3 m', '', 'Petits effets magiques'],
  'Projectile magique': [1, 'Action', '36 m', '', '3 traits de 1d4+1 force'],
  'Rayon de givre': [0, 'Action', '18 m', '', '1d8 froid, Vitesse -3 m'],
  'Rayon traçant': [1, 'Action', '36 m', '', '4d6 radiants, puis Avantage'],
  Réparation: [0, '1 min', 'Contact', 'm', 'Répare un objet'],
  Résistance: [0, 'Action', 'Contact', 'c', '-1d4 aux dégâts d’un type'],
  Sanctuaire: [1, 'Bonus', '9 m', 'm', 'Protège une cible, 1 min'],
  Soins: [1, 'Action', 'Contact', '', 'Rend 2d8 + mod. PV'],
  Sommeil: [1, 'Action', '18 m', 'cm', 'Sphère 1,50 m, JS Sag'],
  Thaumaturgie: [0, 'Action', '9 m', '', 'Petits prodiges'],
  'Trait de feu': [0, 'Action', '36 m', '', '1d10 feu'],
  'Vague tonnante': [1, 'Action', 'Soi', '', '4,5 m, JS Con, 2d8'],
};

// Attaque : [nom, caractéristique, dégâts, notes, dégâts sans modificateur].
const HEROES = [
  { cls: 'Barbare', name: 'Skarn Brise-Givre', species: 'Goliath', bg: 'Soldat', up: ['str', 'con'], skills: ['perception', 'survival'],
    pitch: 'Encaisse et frappe fort. Le plus simple à jouer.', ac: c => 10 + M.mod(c, 'dex') + M.mod(c, 'con'), languages: 'Commun, gigant, orc',
    attacks: [['Hache à deux mains', 'str', '1d12', 'Deux mains, Lourde. Botte : Enchaînement'], ['Hachette (4)', 'str', '1d6', 'Légère, lancer 6/18 m. Botte : Ouverture']],
    gear: 'Hache à deux mains, 4 hachettes, paquetage d’explorateur',
    features: `Rage (2 utilisations, 1 rendue par Repos court, toutes par Repos long) : action Bonus, sans armure lourde. Résistance aux dégâts contondants, perforants et tranchants. +2 aux dégâts des attaques de Force. Avantage aux tests et JS de Force. Ni sorts ni Concentration.
Défense sans armure : CA 10 + Dex + Con.
Bottes d’arme (hache à deux mains, hachette).
- Enchaînement : si vous touchez, une attaque contre une 2e créature à 1,50 m de la première (dégâts sans modificateur), une fois par tour.
- Ouverture : si vous blessez la cible, Avantage à votre prochaine attaque contre elle.`,
    traits: 'Froid mordant (2 par Repos long) : +1d6 dégâts de froid quand vous touchez, et Vitesse de la cible réduite de 3 m.\nForte carrure : Avantage pour mettre fin à l’état Agrippé, charge portée accrue.' },

  { cls: 'Barde', name: 'Mirel Chantebrume', species: 'Humain', bg: 'Acolyte', up: ['cha', 'wis'], skills: ['performance', 'persuasion', 'deception'], extra: ['perception'],
    pitch: 'Parle, soutient et soigne le groupe.', ac: c => 11 + M.mod(c, 'dex'), languages: 'Commun, elfique, halfelin', tools: 'Luth, flûte, tambour', alert: true,
    attacks: [['Dague (2)', 'dex', '1d4', 'Finesse, Légère, lancer 6/18 m'], ['Moquerie cruelle', 'Sag', '1d6 psychiques', '18 m, Désavantage à la prochaine attaque']],
    gear: 'Armure de cuir, 2 dagues, luth, paquetage d’artiste', spells: ['Moquerie cruelle', 'Lumières dansantes', 'Charme-personne', 'Couleurs dansantes', 'Mot de guérison', 'Murmures dissonants'],
    initiate: ['Clerc', 'Assistance', 'Flamme sacrée', 'Bénédiction'],
    features: `Inspiration bardique (3 par Repos long) : action Bonus, un allié à 18 m reçoit un d6. Dans l’heure, il peut l’ajouter à un Test d20 raté.
Sorts : Charisme, focaliseur : instrument de musique.`, traits: HUMAIN },

  { cls: 'Clerc', name: 'Brunna Pierrelige', species: 'Nain', bg: 'Acolyte', up: ['wis', 'cha'], skills: ['medicine', 'persuasion'],
    pitch: 'Soigne, protège et tient la ligne.', ac: c => 13 + M.mod(c, 'dex') + 2, shield: true, languages: 'Commun, nain, gnome',
    attacks: [['Masse d’armes', 'str', '1d6', ''], ['Flamme sacrée', 'Dex', '1d8 radiants', '18 m']],
    gear: 'Chemise de mailles, bouclier, masse d’armes, symbole sacré, paquetage d’ecclésiastique',
    spells: ['Assistance', 'Flamme sacrée', 'Thaumaturgie', 'Lumière', 'Bénédiction', 'Bouclier de la foi', 'Rayon traçant', 'Soins'],
    initiate: ['Clerc', 'Résistance', 'Réparation', 'Sanctuaire'],
    effects: [['Ordre divin', 'skills.arcana', 3], ['Ordre divin', 'skills.religion', 3]],
    features: `Sorts : Sagesse, focaliseur : symbole sacré.
Ordre divin (Thaumaturge) : un sort mineur de plus, et le modificateur de Sagesse s’ajoute aux tests d’Arcanes et de Religion.`,
    traits: `Résistance naine : Résistance aux dégâts de poison, Avantage aux JS contre l’état Empoisonné.
Ténacité naine : +1 PV maximum par niveau.
Connaissance de la pierre (2 par Repos long) : action Bonus, Perception des vibrations à 18 m sur la pierre, 10 min.
${NOIR2}` },

  { cls: 'Druide', name: 'Faelwen Sousbois', species: 'Elfe sylvestre', bg: 'Sage', up: ['wis', 'con'], skills: ['nature', 'perception'], extra: ['survival'],
    pitch: 'Magie de la nature, contrôle et soins.', ac: c => 11 + M.mod(c, 'dex') + 2, shield: true, languages: 'Commun, elfique, gobelin, druidique', tools: 'Matériel d’herboriste',
    attacks: [['Bâton (crosse des druides)', 'wis', '1d8', 'Sort actif, 1 min'], ['Poussière d’étoile', 'wis', '1d8 radiants', '18 m', true], ['Serpe', 'str', '1d4', 'Légère']],
    gear: 'Armure de cuir, bouclier, serpe, bâton de combat (focaliseur druidique), paquetage d’explorateur, matériel d’herboriste',
    spells: ['Flammes', 'Crosse des druides', 'Poussière d’étoile', 'Druidisme', 'Amitié avec les animaux', 'Lueurs féeriques', 'Soins', 'Vague tonnante', 'Communication avec les animaux'],
    initiate: ['Magicien', 'Main du mage', 'Lumière', 'Bouclier'],
    effects: [['Ordre primitif', 'skills.arcana', 3], ['Ordre primitif', 'skills.nature', 3]],
    features: `Sorts : Sagesse, focaliseur druidique.
Druidique : langue secrète des druides. Communication avec les animaux est toujours préparé.
Ordre primitif (Mage) : un sort mineur de plus, et le modificateur de Sagesse s’ajoute aux tests d’Arcanes et de Nature.`, traits: ELFE },

  { cls: 'Ensorceleur', name: 'Azhar Braisedor', species: 'Drakéide', bg: 'Acolyte', up: ['cha', 'wis'], skills: ['arcana', 'persuasion'],
    pitch: 'Magie brute et gros dégâts, mais fragile.', ac: c => 10 + M.mod(c, 'dex'), languages: 'Commun, draconique, elfique',
    attacks: [['Éruption ensorcelée', 'cha', '1d8 (type au choix)', '36 m', true], ['Poigne électrique', 'cha', '1d8 foudre', 'Contact', true], ['Dague (2)', 'dex', '1d4', 'Finesse, Légère, lancer 6/18 m']],
    gear: 'Lance, 2 dagues, cristal (focaliseur arcanique), paquetage d’exploration souterraine',
    spells: ['Éruption ensorcelée', 'Lumière', 'Poigne électrique', 'Prestidigitation', 'Armure du mage', 'Mains brûlantes'], initiate: ['Clerc', 'Assistance', 'Flamme sacrée', 'Mot de guérison'],
    features: `Sorts : Charisme, focaliseur arcanique. Avec armure du mage (8 h), la CA passe à 14.
Sorcellerie innée (2 par Repos long) : action Bonus, 1 min. DD de vos sorts d’Ensorceleur +1 et Avantage à leurs jets d’attaque.`, traits: drakeide('dragon d’or', 'feu') },

  { cls: 'Guerrier', name: 'Aldren Fortelame', species: 'Humain', bg: 'Soldat', up: ['str', 'con'], skills: ['perception', 'survival'], extra: ['insight'],
    pitch: 'Solide, polyvalent et facile à prendre en main.', ac: () => 16 + 1, languages: 'Commun, nain, orc', alert: true,
    attacks: [['Épée à deux mains', 'str', '2d6', 'Deux mains, Lourde. Botte : Écorchure'], ['Fléau d’armes', 'str', '1d8', 'Botte : Sape'], ['Javeline (8)', 'str', '1d6', 'Lancer 9/36 m. Botte : Ralentissement']],
    gear: 'Cotte de mailles, épée à deux mains, fléau d’armes, 8 javelines, paquetage d’exploration souterraine',
    features: `Style de combat (Défense) : +1 à la CA en armure, déjà compté.
Second souffle (2 utilisations, 1 rendue par Repos court, toutes par Repos long) : action Bonus, récupérez 1d10 + 1 PV.
Bottes d’arme (épée à deux mains, fléau d’armes, javeline).
- Écorchure : si l’attaque rate, la cible subit quand même 3 dégâts.
- Sape : la cible touchée a le Désavantage à sa prochaine attaque.
- Ralentissement : Vitesse de la cible blessée réduite de 3 m.
La cotte de mailles donne le Désavantage en Discrétion.`, traits: HUMAIN },

  { cls: 'Magicien', name: 'Pim Tournevis', species: 'Gnome des roches', bg: 'Sage', up: ['int', 'con'], skills: ['investigation', 'insight'],
    pitch: 'Un sort pour chaque problème. Demande un peu de lecture.', ac: c => 10 + M.mod(c, 'dex'), languages: 'Commun, gnome, draconique',
    attacks: [['Trait de feu', 'int', '1d10 feu', '36 m', true], ['Rayon de givre', 'int', '1d8 froid', '18 m, Vitesse -3 m', true], ['Dague (2)', 'dex', '1d4', 'Finesse, Légère, lancer 6/18 m']],
    gear: '2 dagues, bâton de combat (focaliseur arcanique), robe, grimoire, paquetage d’érudit',
    spells: ['Lumière', 'Main du mage', 'Rayon de givre', 'Prestidigitation', 'Réparation', 'Armure du mage', 'Projectile magique', 'Sommeil', 'Vague tonnante'],
    initiate: ['Magicien', 'Trait de feu', 'Illusion mineure', 'Bouclier'],
    features: `Sorts : Intelligence, focaliseur arcanique ou grimoire. Avec armure du mage (8 h), la CA passe à 14.
Grimoire : armure du mage, détection de la magie, feuille morte, projectile magique, sommeil, vague tonnante. Quatre sorts préparés, à changer après un Repos long.
Savoir rituel : lancez en rituel un sort du grimoire sans l’avoir préparé (détection de la magie).
Restauration magique (1 par Repos long) : après un Repos court, récupérez un emplacement du 1er niveau.`,
    traits: `Ruse gnome : Avantage aux JS d’Intelligence, de Sagesse et de Charisme.
Lignage des roches : sorts mineurs prestidigitation et réparation, et petits appareils mécaniques (3 à la fois).
${NOIR}` },

  { cls: 'Moine', name: 'Ruk Main-Calme', species: 'Orc', bg: 'Criminel', up: ['dex', 'con'], skills: ['acrobatics', 'insight'],
    pitch: 'Rapide, frappe plusieurs fois à mains nues.', ac: c => 10 + M.mod(c, 'dex') + M.mod(c, 'wis'), languages: 'Commun, orc, gobelin', tools: 'Flûte', alert: true,
    attacks: [['Mains nues', 'dex', '1d6', 'Contondants. Aussi par une action Bonus'], ['Lance', 'dex', '1d6', 'Lancer 6/18 m, 1d8 à deux mains'], ['Dague (7)', 'dex', '1d6', 'Finesse, Légère, lancer 6/18 m']],
    gear: 'Lance, 5 dagues, flûte, paquetage d’explorateur',
    features: `Arts martiaux (sans armure ni bouclier) : une attaque à mains nues par une action Bonus, d6 pour vos dégâts, Dextérité pour attaquer.
Défense sans armure : CA 10 + Dex + Sag.`,
    traits: `Acharnement (1 par Repos long) : à 0 PV sans être tué, vous passez à 1 PV.
Poussée d’adrénaline (2 par Repos court ou long) : Pointe par une action Bonus et 2 PV temporaires.
${NOIR2}` },

  { cls: 'Occultiste', name: 'Nyx Cendrelune', species: 'Tieffelin', bg: 'Acolyte', up: ['cha', 'int'], skills: ['arcana', 'deception'],
    pitch: 'Peu de sorts, mais ils reviennent vite.', ac: c => 13 + M.mod(c, 'dex'), languages: 'Commun, draconique, gobelin',
    attacks: [['Décharge occulte', 'cha', '1d10 force', '36 m', true], ['Trait de feu', 'cha', '1d10 feu', '36 m', true], ['Dague (2)', 'dex', '1d4', 'Finesse, Légère, lancer 6/18 m']],
    gear: 'Armure de cuir (non portée), serpe, 2 dagues, orbe (focaliseur arcanique), livre de savoir occulte, paquetage d’érudit',
    spells: ['Décharge occulte', 'Prestidigitation', 'Trait de feu', 'Thaumaturgie', 'Charme-personne', 'Maléfice', 'Armure du mage'], initiate: ['Clerc', 'Assistance', 'Lumière', 'Soins'],
    features: `Magie de pacte : Charisme, focaliseur arcanique. L’emplacement revient après un Repos court ou long.
Manifestation occulte (Armure d’ombres) : armure du mage sur vous-même, à volonté. La CA de 15 en tient compte (12 sans ce sort).`,
    traits: `Héritage infernal : Résistance aux dégâts de feu, sort mineur trait de feu.
Présence d’outre-monde : sort mineur thaumaturgie.
${NOIR}` },

  { cls: 'Paladin', name: 'Sorah Écaille-d’Argent', species: 'Drakéide', bg: 'Soldat', up: ['str', 'con'], skills: ['persuasion', 'religion'],
    pitch: 'Armure lourde, épée et soins.', ac: () => 16 + 2, shield: true, languages: 'Commun, draconique, nain',
    attacks: [['Épée longue', 'str', '1d8', 'Botte : Sape'], ['Javeline (6)', 'str', '1d6', 'Lancer 9/36 m. Botte : Ralentissement']],
    gear: 'Cotte de mailles, bouclier, épée longue, 6 javelines, symbole sacré, paquetage d’ecclésiastique', spells: ['Châtiment de fournaise', 'Héroïsme'],
    features: `Imposition des mains : réserve de 5 PV par Repos long. Action Bonus, soigne au contact.
Sorts : Charisme, focaliseur : symbole sacré.
Bottes d’arme (épée longue, javeline).
- Sape : la cible touchée a le Désavantage à sa prochaine attaque.
- Ralentissement : Vitesse de la cible blessée réduite de 3 m.
La cotte de mailles donne le Désavantage en Discrétion.`, traits: drakeide('dragon d’argent', 'froid') },

  { cls: 'Rôdeur', name: 'Ilyan Pistevent', species: 'Elfe sylvestre', bg: 'Soldat', up: ['dex', 'con'], skills: ['stealth', 'perception', 'nature'], extra: ['survival'],
    pitch: 'Archer et pisteur, à l’aise en pleine nature.', ac: c => 12 + M.mod(c, 'dex'), languages: 'Commun, elfique, gobelin',
    attacks: [['Arc long', 'dex', '1d8', '45/180 m. Botte : Ralentissement'], ['Épée courte', 'dex', '1d6', 'Finesse, Légère. Botte : Ouverture'], ['Cimeterre', 'dex', '1d6', 'Finesse, Légère']],
    gear: 'Armure de cuir clouté, cimeterre, épée courte, arc long, 20 flèches, carquois, branche de gui (focaliseur druidique), paquetage d’explorateur',
    spells: ['Druidisme', 'Marque du chasseur', 'Frappe piégeuse', 'Soins'],
    features: `Ennemi juré : marque du chasseur toujours préparé, lançable 2 fois par Repos long sans emplacement.
Sorts : Sagesse, focaliseur druidique.
Bottes d’arme (arc long, épée courte).
- Ralentissement : Vitesse de la cible blessée réduite de 3 m.
- Ouverture : si vous blessez la cible, Avantage à votre prochaine attaque contre elle.`, traits: ELFE },

  { cls: 'Roublard', name: 'Tessa Doigts-Vifs', species: 'Halfelin', bg: 'Criminel', up: ['dex', 'con'], skills: ['acrobatics', 'perception', 'investigation', 'deception'], expert: ['stealth', 'sleightOfHand'],
    pitch: 'Discret, habile, frappe là où ça fait mal.', ac: c => 11 + M.mod(c, 'dex'), languages: 'Commun, halfelin, elfique, gnome, argot des voleurs', alert: true,
    attacks: [['Épée courte', 'dex', '1d6', 'Finesse, Légère. Botte : Ouverture'], ['Dague (4)', 'dex', '1d4', 'Lancer 6/18 m. Botte : Coup double'], ['Arc court', 'dex', '1d6', '24/96 m, Deux mains']],
    gear: 'Armure de cuir, 2 dagues, épée courte, arc court, 20 flèches, carquois, outils de voleur, paquetage de cambrioleur',
    features: `Attaque sournoise : une fois par tour, +1d6 dégâts avec une arme Finesse ou à distance si vous avez l’Avantage, ou si un allié est à 1,50 m de la cible (sans Désavantage).
Expertise : Discrétion et Escamotage.
Argot des voleurs : langue secrète.
Bottes d’arme (épée courte, dague).
- Ouverture : si vous blessez la cible, Avantage à votre prochaine attaque contre elle.
- Coup double : l’attaque supplémentaire de la propriété Légère se fait dans l’action Attaque, une fois par tour.`,
    traits: `Chance : relancez un 1 obtenu au d20.
Brave : Avantage aux JS contre l’état Effrayé.
Agilité halfeline : traversez l’espace d’une créature plus grande.
Discrétion naturelle : Furtivité possible derrière une créature plus grande.` },
];

const ascii = n => (n < 0 ? '' : '+') + n;
function build(h) {
  const k = CLASSES[h.cls], bg = BACKGROUNDS[h.bg], sp = SPECIES[h.species], c = M.blank();
  Object.keys(M.ABILITIES).forEach((a, i) => { c.abilities[a] = k.base[i]; });
  c.abilities[h.up[0]] += 2; c.abilities[h.up[1]] += 1;
  k.saves.forEach(a => { c.saves[a].p = 1; });
  [...h.skills, ...bg.skills, ...(h.extra || [])].forEach(s => { c.skills[s].p = 1; });
  (h.expert || []).forEach(s => { c.skills[s].p = 2; });
  k.armor.forEach(a => { c.armor[a] = true; });
  Object.assign(c, {
    name: h.name, cls: h.cls, species: h.species, background: h.bg, size: sp.size, speed: sp.speed, ac: h.ac(c), shield: !!h.shield,
    hdMax: '1d' + k.die, languages: h.languages, weaponProf: k.weapons, toolProf: [bg.tool, h.tools].filter(Boolean).join(', '),
    features: h.features, traits: h.traits, equipment: h.gear + '\n' + h.bg + ' : ' + bg.gear,
  });
  c.hp = c.hpMax = k.die + M.mod(c, 'con') + (sp.hp || 0);
  c.coins.gp = k.gold + bg.gold;
  const [liste, m1, m2, sort] = h.initiate || [];
  const own = { Acolyte: initie(liste, `${m1} et ${m2}`, sort), Sage: initie(liste, `${m1} et ${m2}`, sort), Criminel: VIGILANT, Soldat: SAUVAGERIE }[h.bg];
  c.feats = [own, h.alert && own !== VIGILANT && VIGILANT].filter(Boolean).join('\n');
  c.effects = [...(h.alert ? [['Vigilant', 'init', 2]] : []), ...(h.effects || [])]
    .map(([name, target, value]) => ({ on: true, name, kind: 'other', target, value }));
  if (k.cast) { c.spellAbility = k.cast; c.slots[0].total = k.slots; }
  c.spells = [...(h.spells || []), ...(h.initiate ? h.initiate.slice(1) : [])].map(name => {
    const [level, time, range, crm, notes] = SPELLS[name];
    return { name, level, time, range, notes, c: crm.includes('c'), r: crm.includes('r'), m: crm.includes('m') };
  }).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'fr'));
  // Une majuscule (« Sag ») désigne un jet de sauvegarde de la cible.
  c.weapons = h.attacks.map(([name, a, dmg, notes, plain]) => (a in M.ABILITIES
    ? { name, atk: ascii(M.mod(c, a) + M.prof(c)), dmg: plain ? dmg : dmg + ascii(M.mod(c, a)), notes }
    : { name, atk: `DD ${M.spellDc(c)} ${a}`, dmg, notes }));
  return M.normalize(c);
}
export const PREGENS = HEROES.map(({ cls, species, pitch }) => ({ cls, species, pitch }));
export const pregen = cls => build(HEROES.find(h => h.cls === cls));
export const recipe = cls => HEROES.find(h => h.cls === cls);
