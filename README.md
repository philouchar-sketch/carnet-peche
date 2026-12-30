# Carnet de pêche pour Android

Application web installable en français. Elle permet de saisir une capture, sa date et son heure, son espèce, son lieu, sa longueur, son poids, ses coordonnées GPS, son statut (remise à l’eau ou gardé), ses notes et une photo facultative. L’historique permet de modifier et supprimer une capture. L’export crée un fichier Excel .xlsx contenant les données textuelles et numériques, sans les photos.

## Installation

1. Publier le contenu du dossier sur un hébergement web statique accessible en HTTPS. Les fichiers doivent rester ensemble à la même adresse de dossier.
2. Ouvrir l’adresse de `index.html` dans Chrome sur Android.
3. Dans le menu de Chrome, choisir « Ajouter à l’écran d’accueil » ou « Installer l’application » si proposé.
4. Autoriser la localisation lorsque le téléphone le demande. Le GPS web nécessite HTTPS (ou localhost pour un test sur le même appareil).

La première ouverture doit se faire en ligne. Une fois les fichiers mis en cache, la saisie et l’export fonctionnent hors connexion. La consultation d’une carte peut nécessiter Internet.

## Données et sauvegarde

Les captures sont enregistrées dans le stockage local du navigateur, sur cet appareil et pour cette adresse web. Elles ne sont pas synchronisées. Effacer les données du navigateur, changer d’adresse ou utiliser la navigation privée peut entraîner une perte d’accès aux captures. Les photos sont réduites et stockées localement. Le stockage du navigateur est limité. En cas de manque d’espace, l’application signale l’échec de la sauvegarde. Exporter régulièrement les données Excel. Les photos ne sont pas incluses dans cet export.

## Essai sur ordinateur

Servir ce dossier avec un serveur HTTP local et ouvrir l’adresse localhost dans un navigateur récent. Ouvrir directement le fichier HTML ne permet pas de tester l’installation hors connexion et peut empêcher le GPS.
