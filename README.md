# ArchiTracker 🎯

**[architracker.netlify.app](https://architracker.netlify.app)**

Tracker pour suivre votre progression sur la quête **L'Éternelle Moisson** vers le **Dofus Ocre**.

## À propos

ArchiTracker permet de cocher les 286 archimonstres nécessaires à l'obtention du Dofus Ocre. La progression est sauvegardée automatiquement dans votre navigateur.

## Fonctionnalités

- **286 archimonstres** dans l'ordre officiel de la quête (étapes 20-34)
- **Filtrage par étape** - cliquez sur un numéro pour voir ses archimonstres
- **Recherche** par nom
- **Sauvegarde automatique** (localStorage)

## Sources des données

### Images
Les images des monstres proviennent de **[DofusDB](https://dofusdb.fr/)** via leur API publique :
```
https://api.dofusdb.fr/img/monsters/{id}.png
```

### Liste des archimonstres
La liste des 286 archimonstres et leur ordre par étape provient de la quête officielle "L'Éternelle Moisson" du jeu Dofus.

## Technologies

- Vite + Vanilla JS
- CSS custom (design sombre)
- localStorage pour la persistence

## Crédits

- **Ankama** - Dofus, les archimonstres et la quête de l'Ocre
- **DofusDB** - API et images des monstres
