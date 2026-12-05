This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## API et authentification

Configurez l’URL de base du backend Laravel dans `.env` :

```env
API_BASE_URL=http://127.0.0.1:8000/api
```

Les routes `/api/auth/*` de Next transmettent les opérations d’authentification au backend. Le JWT est conservé dans un cookie `HttpOnly`, `SameSite=Lax` et `Secure` en production; il n’est pas stocké dans Redux ni exposé au navigateur. Les appels métier authentifiés peuvent utiliser `/api/backend/*`, qui ajoute le JWT côté serveur.

Le fichier `proxy.ts` protège les routes `/admin/*` en vérifiant la présence du cookie. Les endpoints Laravel restent responsables de valider le JWT et les permissions.

## Espace d’administration

Les listes d’employés, de sites, d’horaires, de présences et de notifications utilisent l’API Laravel via RTK Query. Les alertes sont diffusées en temps réel via Laravel Reverb; l’interface actualise aussi les notifications toutes les 30 secondes en secours. Les employés peuvent déposer des demandes de congé/absence; l’administration peut les approuver ou les refuser. Aucun solde de congés n’est calculé pour le moment. Les rapports d’administration filtrent les pointages par période, employé et site, avec export XLSX et impression au format PDF. La création et l’activation/désactivation des employés ainsi que le marquage des notifications comme lues sont également reliés au backend. À la création d’un employé, un badge QR est émis et présenté sous forme de carte imprimable. Le code QR n’est renvoyé qu’une fois; en cas de perte, réémettez le badge, ce qui invalide l’ancien.

Configurez côté Next.js les variables publiques correspondant à l’application Reverb du backend :

```env
NEXT_PUBLIC_REVERB_APP_KEY=local
NEXT_PUBLIC_REVERB_HOST=localhost
NEXT_PUBLIC_REVERB_PORT=8080
NEXT_PUBLIC_REVERB_SCHEME=http
```

Le nom d’hôte doit être joignable par le navigateur de chaque utilisateur. En production, utilisez un hôte public et `https`/`wss`; la clé d’application est publique, contrairement au secret Reverb qui ne doit jamais être exposé au navigateur. Le canal privé utilise le cookie JWT HttpOnly via le proxy Next; le jeton n’est jamais transmis au code client.

En développement, démarrez les processus Laravel séparément dans `backapi` :

```bash
php artisan reverb:start --host=0.0.0.0 --port=8080
php artisan queue:work
php artisan schedule:work
```

Le worker traite les diffusions en file d’attente et le scheduler contrôle les absences chaque minute. En production, maintenez Reverb et le worker avec votre gestionnaire de processus, et configurez le cron Laravel standard (`php artisan schedule:run` chaque minute).

Les profils admin, RH et employé sont reliés au backend : informations personnelles, changement de mot de passe et préférences de notifications sont enregistrés par compte. Le scheduler envoie aussi un message d’anniversaire le jour de naissance des comptes actifs, une seule fois par année.

## Borne de pointage QR

La page `/` lit les badges QR avec la caméra et transmet les arrivées/départs à l’API. Les badges employés sont émis par `POST /api/v1/admin/users/{uuid}/attendance-badge`; la clé de borne est émise par `POST /api/v1/admin/work-sites/{uuid}/attendance-kiosk`. Configurez cette dernière dans `ATTENDANCE_KIOSK_TOKEN` du `.env` serveur de Next, puis redémarrez Next.js. Cette clé ne doit jamais être préfixée par `NEXT_PUBLIC_` ni envoyée au navigateur.

La caméra nécessite une autorisation du navigateur; `localhost` est accepté comme origine sécurisée. L’API Laravel reste la source de vérité pour valider le badge, la borne et l’horaire.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
