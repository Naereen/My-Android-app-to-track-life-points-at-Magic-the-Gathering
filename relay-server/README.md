# MTG Life Tracker - Local Relay Server (LAN/Wi‑Fi)

Serveur Node.js minimaliste pour relayer les updates de partie via SSE.

![demo-screenshot.png](demo-screenshot.png)

Objectif :

- Smartphone (contrôleur) envoie les updates en `POST /api/stream` ;
- Overlay (PC OBS, navigateur) écoute en `GET /api/stream` via SSE.

Un mode sombre est disponible dans la page web d'overlay :

![demo-screenshot-8players-dark.png](demo-screenshot-8players-dark.png)

Ce serveur local de relay n'a aucune dépendance externe, uniquement `Node.js`.

## 1) Lancer le serveur relay

Prérequis : Node.js 18+

```bash
cd relay-server
npm start
```

Par défaut, les paramètres seront :

- Host : `0.0.0.0`
- Port : `8787`
- URL LAN HTTP typique : `http://192.168.1.113:8787`
- URL LAN HTTPS typique : `https://192.168.1.113:8787`

Variables optionnelles :

```bash
HOST=0.0.0.0 PORT=8787 CORS_ALLOW_ORIGIN=* npm start
```

### HTTPS relay (required by HTTPS app pages)

The app uses HTTPS both on GitHub Pages and in local Vite development (`@vitejs/plugin-basic-ssl`).
Browsers block `HTTPS -> HTTP` connections (mixed content), so an HTTP relay can only be used from an HTTP page.

To serve the relay directly with TLS, provide a private key and certificate:

```bash
HTTPS_KEY_PATH=/path/to/relay.key \
HTTPS_CERT_PATH=/path/to/relay.crt \
HOST=0.0.0.0 PORT=8787 CORS_ALLOW_ORIGIN=* npm start
```

For a local-only test, the Vite basic-SSL PEM can be reused even though it is a
self-signed development certificate. Its cache file contains both the private key
and the certificate, so pass the same path twice:

```bash
HTTPS_KEY_PATH="../node_modules/.vite/basic-ssl/_cert.pem" \
HTTPS_CERT_PATH="../node_modules/.vite/basic-ssl/_cert.pem" \
HOST=0.0.0.0 PORT=8787 CORS_ALLOW_ORIGIN=* npm start
```

This file is generated/cached by `@vitejs/plugin-basic-ssl` and is **not a publicly trusted certificate**.
The browser must trust it or show a certificate exception,
and the certificate must match the hostname used by the relay URL. It is therefore
only suitable for local development. It normally names `localhost` and loopback
addresses, not a LAN IP such as `192.168.1.113`. For a LAN HTTPS relay, use
`mkcert` or a reverse proxy with a valid certificate for the LAN hostname/IP.
The Vite certificate cannot make an HTTPS relay valid for GitHub Pages.

The key and certificate must be trusted by the browser and valid for the hostname or IP address
used in the relay URL. For LAN testing, a locally-trusted certificate from `mkcert` is recommended.
The certificate name must include the PC's LAN IP (or LAN DNS name), for example:

```text
https://192.168.1.113:8787
```

## 2) Configurer le smartphone (Contrôleur)

Dans ton app :

- Activer `isStreamMode`
- Régler `remoteServerUrl` à l'URL du relay (sans `/api/stream`), par ex:
  - `https://192.168.1.113:8787` (HTTPS app or HTTPS page)
  - `http://192.168.1.113:8787` (HTTP app page only)

L'app enverra automatiquement les changements de PV vers :

- `POST https://192.168.1.113:8787/api/stream`

## 3) Ouvrir l'overlay stream

URL overlay (sur GitHub Pages ou ton hébergement statique):

```text
http://localhost:5173/stream?server=http://192.168.1.113:8787
```

When the overlay is opened from GitHub Pages or HTTPS local development, instead you have to use a `https://` protocol, in the
`server` parameter:

```text
https://naereen.github.io/My-Android-app-to-track-life-points-at-Magic-the-Gathering/stream?server=https://192.168.1.113:8787
```

L'overlay écoute alors :

- par défaut en HTTP : `GET https://192.168.1.113:8787/api/stream`
- ou en HTTPS : `GET https://192.168.1.113:8787/api/stream`

## 4) Vérifier que le relay tourne

```bash
curl http://192.168.1.113:8787/health
# ou peut-être en HTTPS si le relay est lancé avec TLS :
curl https://192.168.1.113:8787/health
```

Réponse attendue:

```json
{"ok":true,"connectedClients":0,"updatedAt":...}
```

## Notes réseau

- Tous les appareils doivent être sur le même LAN/Wi‑Fi.
- Ouvrir le port `8787` dans le firewall du PC serveur si nécessaire.
- Si un reverse-proxy Nginx est utilisé, désactiver le buffering SSE sur cette route.
