NOUVEAU DESIGN — LIVRE D’OR AUDIO MAMOUR & LAURINE

Fichiers du site :
- index.html : page publique
- styles.css : design et mise en page responsive
- app.js : enregistrement, écoute, recommencement et envoi
- config.js : URL et clé publique Supabase
- admin.html / admin.js : espace privé des mariés

IMPORTANT AVANT PUBLICATION
1. Ce dossier remplace les fichiers du site, pas le projet Supabase.
2. Conservez les paramètres Supabase existants. Ne relancez pas supabase-setup.sql si les tables et politiques sont déjà créées.
3. Dans config.js, remplacez uniquement les deux valeurs :
   SUPABASE_URL = URL du projet
   SUPABASE_ANON_KEY = clé anon public ou publishable
4. N’utilisez jamais une clé service_role ou secret dans le site.
5. Créez l’utilisateur administrateur dans Supabase > Authentication > Users.
6. Publiez avec GitHub Pages. Le microphone nécessite une page HTTPS et l’autorisation du navigateur.
7. Testez un message depuis la page publique, puis connectez-vous à admin.html pour vérifier l’écoute.

Le bucket Storage doit s’appeler exactement voice-messages et rester privé.
La table doit être public.voice_messages avec les colonnes guest_name, audio_path,
duration_seconds et created_at.

NOTE TYPOGRAPHIQUE
Le projet charge Great Vibes et Cormorant Garamond depuis Google Fonts comme approximation romantique.
Pour utiliser exactement Hello Paris, il faudra intégrer le fichier de police sous licence (TTF/OTF) et déclarer @font-face dans styles.css.

La photo d’en-tête actuelle est une image distante de démonstration. Pour un rendu stable et parfaitement adapté, remplacez-la par votre propre photo de décoration de mariage, si vous en avez une.
