# ArchiTracker 🎯

Tracker pour suivre votre progression sur la quête **L'Éternelle Moisson** vers le **Dofus Ocre**.

![ArchiTracker Logo](public/logo.png)

## Fonctionnalités

- ✅ **286 archimonstres** officiels dans l'ordre de la quête
- 🎯 **Filtrage par étape** (20-34) - cliquez sur une étape pour afficher ses archimonstres
- 🔍 **Recherche** instantanée par nom
- 📊 **Progression** globale et par étape
- 💾 **Sauvegarde automatique** dans le navigateur (localStorage)
- 🌙 **Design sombre** premium

## Installation

```bash
# Cloner le projet
git clone <url-du-repo>
cd dofus-archimonstre-tracker

# Installer les dépendances
npm install

# Lancer en dev
npm run dev
```

Ouvrir http://localhost:5173/

## Utilisation

1. **Marquer un archimonstre** : Cliquez sur sa carte pour le marquer comme capturé
2. **Filtrer par étape** : Cliquez sur un numéro d'étape (20-34) pour voir uniquement ses archimonstres
3. **Rechercher** : Tapez le nom d'un archimonstre dans la barre de recherche
4. **Filtrer par statut** : Utilisez les boutons "Tous", "Possédés", "Manquants"
5. **Réinitialiser** : Cliquez sur "Réinitialiser" pour effacer toute la progression

## Structure de la quête

| Étapes | Contenu |
|--------|---------|
| 1-16 | Monstres normaux |
| 17-19 | Boss de donjons |
| **20-34** | **286 Archimonstres** |
| 35 | Kralamoure Géant |

## Technologies

- [Vite](https://vitejs.dev/) - Build tool
- Vanilla JS/HTML/CSS
- [DofusDB](https://dofusdb.fr/) - Images des monstres

## Structure du projet

```
├── index.html          # Page principale
├── main.js             # Logique de l'application
├── data/
│   ├── archimonstres.js  # Liste des 286 archimonstres
│   └── storage.js        # Gestion localStorage
├── styles/
│   ├── tokens.css        # Variables CSS
│   └── main.css          # Styles
└── public/
    └── logo.png          # Logo ArchiTracker
```

## Licence

MIT
