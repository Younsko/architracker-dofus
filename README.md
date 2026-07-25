# ArchiTracker

**[architracker.netlify.app](https://architracker.netlify.app)**

Tracker pour suivre votre progression sur la quête **L'Éternelle Moisson** vers le **Dofus Ocre**.

## A propos

ArchiTracker permet de cocher les captures necessaires a l'obtention du Dofus Ocre. La progression est sauvegardee automatiquement dans votre navigateur et peut etre synchronisee avec un compte.

## Fonctionnalites

- **338 captures** dans l'ordre officiel de la quete Ocre 3.5 : boss, archimonstres, puis Kralamoure.
- **Filtrage par etape** : cliquez sur un numero pour voir les captures de l'etape.
- **Recherche** par nom.
- **Marche / echanges** par serveur.
- **Contacts structures** pour les echanges : Discord, pseudo jeu, mail ou autre.
- **Offres actives** avec expiration et masquage local.
- **Onboarding visuel** avec guide pas-a-pas et profil personnalisable.
- **Sauvegarde automatique** locale et cloud.

## Migrations Supabase utiles

Après restauration de la base, lancer dans le SQL Editor :

- `data/missions.sql` pour activer plusieurs missions Ocre par compte.
- `data/trades_profile_upgrade.sql` pour les contacts structurés, l'expiration des offres et les stats marché.
- `data/security_hardening.sql` pour supprimer la view publique `profile_cards`, forcer la RLS et resserrer les accès API.
- `data/monster_prices.sql` pour activer les prix moyens publics, l'historique daté et les opportunités à capturer.

## Images

Les images des monstres sont stockees dans le depot sous `public/assets/monsters/` et servies localement via `/assets/monsters/{id}.png`.

Le script `scripts/fetch_images.js` sert uniquement a rapatrier en local d'eventuelles nouvelles images distantes ajoutees dans les fichiers de donnees.

## Sources des donnees

La liste de la quete Ocre 3.5 a ete verifiee avec Dofus pour les Noobs et DofusDB. Les visuels restent des assets du jeu Dofus.

## Technologies

- Vite + Vanilla JS
- Supabase
- Netlify
- CSS custom

## Credits

- **Ankama** - Dofus, les monstres, les archimonstres et la quete de l'Ocre.
- **DofusDB** - source initiale de reference pour les visuels.
