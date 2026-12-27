# Fiches de personnage D&D 2024

Application web installable (PWA) pour gérer plusieurs personnages D&D 2024, y compris hors ligne :
<https://lekstonjm.github.io/character-sheet/>

- Modificateurs, sauvegardes, compétences, initiative et DD des sorts sont calculés.
- Douze personnages de niveau 1 prêts à jouer, un par classe.
- Des effets facultatifs (objet magique, malédiction...) modifient caractéristiques, compétences,
  sauvegardes et initiative. Ils se cumulent, ou fixent la valeur (le dernier de la liste l'emporte, sans cumul).
- Import et export de la feuille officielle 2024 au format PDF, sauvegarde en JSON, impression.
- Les fiches restent dans le navigateur (`localStorage`). Rien n'est envoyé sur un serveur.

## Feuille officielle

Le PDF de Wizards of the Coast n'est pas inclus. Au premier export, l'application demande une feuille vierge :

- [française](https://media.dndbeyond.com/compendium-images/marketing/FR_Character_Sheet.pdf) (sans champs, l'application les ajoute) ;
- [anglaise remplissable](https://media.dndbeyond.com/compendium-images/free-rules/ph/character-sheet.pdf).

L'import lit les champs d'un PDF remplissable. Un scan ou un PDF aplati ne peut pas être lu.

Les effets sont écrits en clair dans le PDF, une ligne chacun : « Équipement » pour les objets magiques, « Passé et
personnalité » pour le reste. Une ligne ajoutée à la main dans ce format est reconnue à l'import :

```
[Objet magique] Cape elfique : Discrétion +2
[Objet magique] Bandeau d'intelligence : Intelligence = 19 (base 12)
[Malédiction] Œil maudit : Compétences (Sagesse) -2 (inactif)
```

## Personnages prêts à jouer

Ils sont décrits dans `js/pregens.js` et construits avec les valeurs standard, un historique, une espèce et l'équipement
de départ du SRD 5.2.1. `npm test` contrôle leur conformité.

Cette œuvre inclut du matériel issu du System Reference Document 5.2.1 (« SRD 5.2.1 ») de Wizards of the Coast LLC,
disponible à l’adresse https://www.dndbeyond.com/srd. Le SRD 5.2.1 est régi par la Licence Creative Commons Attribution
4.0 International, disponible à l’adresse https://creativecommons.org/licenses/by/4.0/legalcode.

## Mise en ligne

Chaque push sur `main` lance les tests puis publie le site (`.github/workflows/pages.yml`).
Dans Settings > Pages, la source doit être « GitHub Actions ».

## Développement

```sh
python3 -m http.server          # puis http://localhost:8000
npm test
FEUILLES="feuille-en.pdf:en,feuille-fr.pdf:fr" npm test   # aller-retour sur de vrais PDF
```

Si la liste des fichiers change, la mettre à jour dans `sw.js` et incrémenter `CACHE`.

[pdf-lib](https://pdf-lib.js.org) (licence MIT) est inclus dans `vendor/`,
la police Alegreya Sans (licence OFL) dans `fonts/`. Projet non officiel, sans lien avec Wizards of the Coast.
