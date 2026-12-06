# Gestion de présence — interface web

Application web Next.js pour les employés, le service RH et l’administration. Elle s’appuie sur l’API Laravel du dépôt `backapi` pour les comptes, les pointages et les données métier.

## Prérequis

- Node.js compatible avec Next.js 16
- pnpm 11
- L’API Laravel démarrée (voir [`../backapi/README.md`](../backapi/README.md))

## Installation et démarrage

Depuis `presenceapp` :

```bash
pnpm install
```

Créer `.env.local` et indiquer l’URL de l’API :

```env
API_BASE_URL=http://127.0.0.1:8000/api
```

Démarrer l’interface :

```bash
pnpm dev
```

Ouvrir [http://localhost:3000](http://localhost:3000). Pour une version de production, utiliser `pnpm build` puis `pnpm start`.

## Fonctionnalités

- **Employé** : pointage par badge QR, historique des présences, horaires, missions et tâches, congés, profil, préférences de notifications, suivi des paiements de paie et demandes RH (démission, augmentation ou autre demande).
- **RH et administration** : employés et départements, sites, horaires et modèles de planning, congés, missions, suivi des demandes RH, rémunérations, échéances de paie, rapports et historique des opérations.
- **Paie** : estimation mensuelle à partir du salaire fixe et suivi des paiements. Les versements et reports sont enregistrés dans l’application; aucun transfert bancaire n’est déclenché automatiquement.
- **Notifications** : notifications applicatives, avec actualisation périodique et diffusion Reverb lorsque le service est configuré.
- **Célébration d’anniversaire** : animation dans l’espace de travail le jour de l’anniversaire renseigné dans le profil.

## Sécurité et variables d’environnement

Les routes `/api/auth/*` transmettent l’authentification au backend. Le JWT est conservé dans un cookie `HttpOnly`; les appels métier passent par `/api/backend/*`. Le backend demeure responsable de vérifier le rôle et les autorisations. N’ajoutez jamais de secret serveur à une variable `NEXT_PUBLIC_*`.

Pour les notifications en temps réel, configurez les informations publiques du serveur Reverb dans `.env.local` :

```env
NEXT_PUBLIC_REVERB_APP_KEY=local
NEXT_PUBLIC_REVERB_HOST=localhost
NEXT_PUBLIC_REVERB_PORT=8080
NEXT_PUBLIC_REVERB_SCHEME=http
```

En production, utilisez l’hôte public et HTTPS/WSS. La clé de borne est un secret serveur distinct :

```env
ATTENDANCE_KIOSK_TOKEN=secret_emis_par_le_backend
```

Émettez cette clé depuis le backend pour le site concerné. Elle ne doit pas être exposée au navigateur. La caméra de pointage nécessite une origine sécurisée (HTTPS ou `localhost`) et l’autorisation d’accès à la caméra.

## Contrôles

```bash
pnpm lint
pnpm exec tsc --noEmit
```

Les nouvelles fonctions et leurs changements sont répertoriés dans [`CHANGELOG.md`](CHANGELOG.md).
