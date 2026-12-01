# Hosting the web page

The page is a static site: no database, no backend, no secrets. The live copy is meant to run at
[art.roseetiket.nl](https://art.roseetiket.nl); replace that name if you host your own.

## 1. DNS

Add an `A` record for the sub-domain `art` pointing to your server's public IP address (and an `AAAA`
record if the server uses IPv6). Check it before requesting a certificate:

```sh
nslookup art.roseetiket.nl
```

## 2. Choose one way to serve it

### A. Docker with Nginx Proxy Manager

This is the setup of the live copy. [`deploy.yml`](../.github/workflows/deploy.yml) runs on every push to
`main`: it tests the project and the image, copies the repository to `/opt/projects/contributionartist` on
the server, builds there and starts the container. It needs these secrets in the GitHub Environment `test`:

| Secret | Value |
| --- | --- |
| `VPS_HOST` | Server address |
| `VPS_USER` | SSH user, allowed to run Docker |
| `VPS_SSH_KEY` | Private SSH key of that user (use a key dedicated to this repository) |
| `VPS_SSH_KNOWN_HOSTS` | Recommended: output of `ssh-keyscan <server>` |

The page joins the proxy's Docker network, `infra` by default, and publishes port `5244` on the server's
`127.0.0.1` only, for health checks. To run it by hand elsewhere:

```sh
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.npm.yml up -d --build
curl -I http://127.0.0.1:5244
```

If your proxy uses another network, set `PROXY_NETWORK=<network-name>` in `deploy/.env`.

In Nginx Proxy Manager, add a **Proxy Host**:

| Field | Value |
| --- | --- |
| Domain Names | `art.roseetiket.nl` |
| Scheme | `http` |
| Forward Hostname / IP | `contribution-artist` |
| Forward Port | `80` |

### Docker with a proxy installed directly on the server

Run only `docker compose -f deploy/docker-compose.yml up -d --build`, then add a site for your domain
with `proxy_pass http://127.0.0.1:5244;`.

### B. Plain files, without Docker

Build on any computer with Node.js 22.18 or later:

```sh
npm ci
npm run build
```

Copy the **contents** of `dist/` to `/var/www/art` on the server, copy [`deploy/nginx.conf`](../deploy/nginx.conf)
to `/etc/nginx/conf.d/art.conf`, then:

```sh
nginx -t && nginx -s reload
```

With openresty the configuration folder differs; include the same `server` block wherever your other
sites are defined.

## 3. HTTPS

- Nginx Proxy Manager: on the Proxy Host's SSL tab, request a Let's Encrypt certificate and enable
  "Force SSL".
- nginx with certbot: `certbot --nginx -d art.roseetiket.nl`

## Updating

- Live copy: push to `main`.
- Docker by hand: update the copy on the server, then run the same `docker compose ... up -d --build` command again.
- Plain files: build again and replace the contents of `/var/www/art`.

## Privacy note

The calendar is computed in the visitor's browser. The chosen word and year also appear in the page
address, so opening a bookmarked link records them in the server's access log like any other request.
