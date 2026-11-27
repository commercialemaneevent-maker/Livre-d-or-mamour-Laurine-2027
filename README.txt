LIVRE D’OR AUDIO — MAMOUR & LAURINE
Projet neuf — version de départ

CONTENU
- index.html : page publique des invités
- styles.css : identité visuelle romantique et italique
- app.js : enregistrement, écoute, dépôt Storage, insertion en base
- admin.html / admin.js : espace privé des mariés
- config.js : paramètres publics Supabase à renseigner
- supabase-setup.sql : table et politiques RLS de départ

IDENTITÉ VISUELLE
Calligraphie romantique (Great Vibes et Parisienne), textes en Cormorant Garamond italique.
Monogramme M | L, prénoms Mamour & Laurine, date 18 décembre 2027.
Les trois promesses 01/02/03 sont alignées horizontalement et passent en pile sur petit écran uniquement si nécessaire.

MISE EN PLACE
1. Créer un nouveau projet Supabase (ou réutiliser le projet existant si vous le souhaitez).
2. Dans Storage, créer un bucket nommé voice-messages et le laisser PRIVATE.
3. Exécuter supabase-setup.sql dans le SQL Editor.
4. Créer le compte administrateur dans Supabase Authentication > Users.
5. Copier l'URL du projet et la clé anon/publishable dans config.js.
6. Publier les fichiers sur un nouvel espace GitHub Pages.
7. Tester un message court depuis le site public, puis vérifier la ligne dans public.voice_messages et le fichier dans Storage.
8. Se connecter à admin.html avec le compte administrateur pour écouter le message.

IMPORTANT
- Ne jamais mettre la clé service_role dans config.js ou dans un fichier publié.
- Le message d'erreur de l'envoi distingue maintenant le dépôt du fichier audio et l'insertion de ses métadonnées en base.
- Les fichiers audio déposés restent privés. Les liens d'écoute de l'administration expirent après 24 heures.
- Les URL/clé Supabase ne sont pas incluses dans cette archive : elles doivent être ajoutées par vous dans config.js.
- Ce projet est un nouveau socle. Il n'est pas encore connecté ni publié sur votre compte.
