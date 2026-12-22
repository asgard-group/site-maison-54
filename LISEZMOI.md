# Maison 54 — landing page

Site vitrine statique (HTML / CSS / JS, sans dépendance), responsive.

## Ouvrir le site
Double-cliquez sur `index.html`.

## Arborescence
```
maison-54/
├── index.html          ← la page
├── css/style.css       ← mise en forme (desktop, tablette ≤ 1100 px, mobile ≤ 640 px)
├── js/main.js          ← menu mobile, apparition au défilement, visionneuse photos
└── assets/
    ├── images/         ← photos optimisées issues de la maquette Figma
    ├── svg/            ← logo, flèche, filet
    └── fonts/          ← polices libres de substitution (licence SIL OFL)
```

## À compléter
- **Polices** : la maquette utilise *Moderat Extended* et *Perpetua Std* (payantes).
  Le site utilise Archivo (étendue) et EB Garamond en remplacement. Si vous avez les licences,
  placez les fichiers .woff2 dans `assets/fonts/` et déclarez-les en haut de `css/style.css`.
- **Pied de page** (absent de la maquette) : mise en page et animation reprises d'un modèle fourni, couleurs et polices du site.
  Les textes `[à compléter]` (partenaires, e-mail, téléphone) sont à remplacer dans `index.html`.
  Le formulaire « Prendre contact » n'envoie rien tant que l'adresse `CONTACT_EMAIL` est vide dans `js/main.js` ;
  renseignez-la pour ouvrir le logiciel de messagerie, ou branchez un service de formulaire.
  Le grand texte « MAISON 54 » se change avec `data-text` sur `.footer__bigtext`.

## Animation « Nos espaces » et galerie
Au défilement, les photos du collage passent en fond pendant que la première photo de la galerie
s'ouvre par un zoom, à sa place (à gauche, à la taille de la maquette), avec son texte à droite.
Ensuite chaque photo en recouvre la précédente et le texte change, toujours au même endroit.
- **Ordinateur :** la galerie reste fixe à l'écran pendant que l'on défile (≈ 6 écrans de défilement).
  Les photos sont collées au bord gauche, en haut et en bas de l'écran (1181 px de large à 1920 px), avec le texte à droite. Cadrage de la maquette, côtés légèrement rognés si la fenêtre est plus haute que 859 px. Fichiers : `assets/images/galerie-1…7-*.jpg` (exportés de Figma, déjà recadrés).
- **Tablette, mobile, fenêtre basse :** la photo, sur toute la largeur de l'écran, reste collée en haut, le texte défile en dessous,
  et la photo change à la place quand on arrive au texte suivant.
- Pour changer une photo ou un texte : modifiez le bloc `<section class="gallery">` dans `index.html`
  (les photos dans `.gallery__slide`, les textes dans `.gallery__text`, dans le même ordre).
  Si vous ajoutez ou retirez une photo, mettez à jour `--n` (nombre de photos) dans `css/style.css`.
- Réglages : `--L` (durée du zoom) et `--S` (durée par photo) dans `css/style.css` ; constantes `L` et `S` dans `js/main.js`.
- Les animations sont coupées automatiquement pour les personnes qui ont demandé « réduire les animations » sur leur appareil.

## Section « Localisation »
- **Ordinateur** (fenêtre d'au moins 1101 px de large et 561 px de haut) : la section reste fixe à l'écran. En défilant, la carte glisse
  par-dessus le titre, puis la liste des stations arrive, ligne par ligne. La section s'assombrit légèrement en sortant.
- **Tablette et mobile** (et si l'appareil est réglé sur « réduire les animations ») : tout s'empile : titre et texte, carte, liste des stations.
- Contenu repris de la maquette : textes, carte (`assets/images/carte-localisation.webp`), boussole (`assets/svg/boussole.svg`) et liste
  des 5 stations avec leurs lignes et leurs temps de marche. Pour modifier une station, un temps ou une ligne : bloc `<ul class="stations">` dans `index.html`.
- À la fin, la Localisation reste en place et « Nos espaces » monte par-dessus comme un calque (la Localisation s'assombrit pendant ce temps).
- Réglages : durée du glissement (65 % de l'animation) et assombrissement : fonction `update` dans `js/main.js` ;
  longueur du défilement : `.loc.is-scene .loc__track { height: 350vh }` dans `css/style.css`.
