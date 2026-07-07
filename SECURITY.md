# Sécurité ArchiTracker

## Après restauration Supabase

1. Lancer `data/security_hardening.sql` dans le SQL Editor Supabase.
2. Relancer Supabase Advisor et vérifier que l'alerte `Security Definer View` a disparu.
3. Régénérer le mot de passe DB si celui-ci a été partagé.
4. Révoquer/régénérer toute `secret key` Supabase partagée hors dashboard.
5. Garder uniquement la clé publishable côté front.

## Données exposées publiquement

- Les profils et missions restent privés via RLS.
- Les offres actives sont publiques par design, car elles contiennent le contact choisi pour l'échange.
- Les offres expirées ne sont plus visibles publiquement.
- Le marché n'interroge plus de view publique de profils.

## Headers Netlify

`netlify.toml` définit CSP, `X-Frame-Options`, `Referrer-Policy`, `X-Content-Type-Options` et `Permissions-Policy`.
