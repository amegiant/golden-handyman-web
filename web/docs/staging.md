# Private staging guide

Tim and Claude own any future host, access, TLS and DNS decisions. This package runs locally. It does not provision a server, certificate, account or hostname. The example hostname is a placeholder. Keep staging isolated from WordPress, the CRM and real leads.

## Password-protected owner review

Use the separate viewer for a temporary review in an authenticated HTTPS preview. It runs from an isolated checkout and is excluded from the deployment image. No changes to production DNS or WordPress are needed.

The proxy may replace the browser's Host header with its local destination. The configured HTTPS hostname still determines the required origin for every form submission. A browser requesting HTML sees the sign-in screen with status 200 so the proxy can display it. Anonymous API requests still receive 401. Neither response includes protected content.

1. Use a clean `web/` without environment files or production credentials. Build with `SITE_ENV=staging pnpm build`. The viewer refuses a build without the global noindex header.
2. Provide a temporary random password in an owner-only (0600) file outside the repository. Use 16–128 printable ASCII characters without spaces. Keep the password out of shell arguments, logs, chat and version control.
3. Set `PREVIEW_PASSWORD_FILE` to that absolute path and `CODEX_PREVIEW_HOST` to the exact HTTPS preview hostname, excluding the scheme and path. Expose only the viewer port through the authenticated HTTPS service. Leave port 3300 on loopback. Run `SITE_ENV=staging PORT=3000 pnpm preview:private`. Omitting the hostname limits review to the local machine at `http://127.0.0.1:3000/`.
4. Verify a fresh browser sees the password form. Only `/robots.txt` is intentionally readable and disallows all paths. Check both the noindex header and HTML meta tag after signing in. The viewer uses a host-only HTTP-only cookie for up to 12 hours. Stopping it invalidates the sessions and clears all test submissions.
5. Use fictional content, `test@example.invalid` and an empty phone field. Use only synthetic photos. Check an estimate at `/contact/`, a partner application at `/partners/` and the sample booking link at `/book-online/`. The example price and Denver windows are generated in the viewer. A successful test ends at `/thank-you/?demo=1`. No appointment, message, conversion or CRM request is created.

The viewer accepts only the sample form endpoints. The local renderer gets anonymous reads with integrations turned off. Public URL metadata stays comparable to the migration baseline. The viewer adds indexing protection at the edge without changing the production build or relaxing the launch audit. Stop the viewer before rebuilding, switching commits or changing the password file.

## Reproduce the image locally

From `web/`, use a local Docker engine with BuildKit. Use the pinned Node 24 base and pnpm lockfile. Only the package installation steps need registry access. The application build runs without a network. No environment file, lead database, raw inventory, reports, private photos or credentials belong in the context. The allowlist in `.dockerignore` is part of the build.

```sh
docker build --build-arg SITE_ENV=staging -t golden-handyman-web:staging .
docker run --rm -i --network none --cap-drop ALL --security-opt no-new-privileges \
  golden-handyman-web:staging node --input-type=module < deploy/check-image.mjs
```

The check starts the real Node server in an offline container, exercises the health command, checks non-root execution and rejects mismatched site modes. It reads server HTML, a script, XML, robots and the public guide. It verifies a single 301, gzip, the noindex header and an unavailable form with an empty POST. It needs no local ports or external credentials. The application starts through `scripts/container.ts` and `scripts/start.ts`, including the public document renderer and ISR. Leave that command in place.

The worker loads TypeScript files directly from the final image. The build imports its entry point with networking disabled to catch missing runtime dependencies. The offline image check also validates a request with email, no phone and a generated test image. It simulates an unavailable CRM, retries the same request and checks that replay creates no second upload. This uses an in-memory queue and local functions. No live worker or integration is enabled.

On a network that uses a managed CA, keep TLS verification enabled. Mount the CA only as a temporary BuildKit secret for the three dependency installation commands and point the package managers at the mount. Exclude the CA and tool-specific configuration from the build context and image.

## Test the proxy without credentials

```sh
docker run --rm -i --network none --entrypoint sh \
  nginx:stable-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce \
  -ec "$(cat deploy/check-proxy.sh)" < deploy/staging.nginx.conf
```

The script passes a copy of the configuration to Nginx on isolated loopback ports. It omits TLS directives and uses an empty authentication file. It checks redirects, 401 responses and noindex on HTML, APIs, private paths, static files, XML and missing paths. A successful result cannot attest to real TLS, accepted credentials or the public routing of a host. Verify those separately on the authorized machine.

## Operator procedure after separate approval

1. **Tim** confirms the exact candidate commit, dedicated staging name and approved infrastructure. Keep production DNS and WordPress unchanged. Use a separate preview hostname with no real integrations. Do not transfer access files, customer data or a production database into staging.
2. **Claude** confirms the edge already has an approved certificate chain, private key and access file outside the checkout. Stop if any are missing. Adapt the hostname everywhere in `deploy/staging.nginx.conf`, including the redirect host pattern, and reference these files by path in the local copy. Verify the TLS names, permissions and the default host policy. The application must never be directly reachable from the network.
3. **Claude** checks the image and its provenance with the offline commands above. On the approved host expose the application only to a proxy on the same machine. The example assumes an unused loopback port 3300. No privileged mode or host filesystem mount is needed.

```sh
docker run -d --name golden-handyman-staging --init --cap-drop ALL \
  --security-opt no-new-privileges --publish 127.0.0.1:3300:3000 \
  --env SITE_ENV=staging golden-handyman-web:staging
docker inspect --format '{{.State.Health.Status}}' golden-handyman-staging
curl --fail --silent --show-error --head http://127.0.0.1:3300/
```

4. **Claude** waits for a healthy container, HTTP 200 and `X-Robots-Tag: noindex` on loopback. Include the template in the dedicated edge's `http` context. Do not install it into a shared WordPress server. Check `nginx -t` with the actual protected files before an authorized reload. The configuration keeps access logs off, overwrites forwarded addresses, strips Basic credentials before the upstream, caps uploads, gzips responses and keeps caching private. Only fingerprinted assets receive immutable caching.
5. **Claude** verifies the public preview boundary without credentials. HTTP must redirect directly to the HTTPS slash variant with 301. HTTPS must challenge with 401 and `WWW-Authenticate`, carry `noindex` even on errors, and reveal no content. Test the home page, service, missing path, XML, robots, JavaScript, media, admin and API. Verify that external connections to the underlying app port fail.
6. **Tim** uses already approved access over HTTPS. Check both screenshot widths, a service, a city, the gallery, navigation and search. Confirm test forms cannot deliver, lead intake is off and no counters contact third parties. Keep credentials out of URLs, command lines and screenshots. Verify 301 for the HTTPS path without a slash, canonical public links, sitemap origins and protection on responses after login.
7. **Claude** runs [A7](a7/README.md) against the private loopback app with the original snapshot. Verify edge behavior separately. The production-mode rehearsal belongs on isolated loopback with all integrations off. Never weaken preview protection to run a comparison.
8. **Tim** records acceptance or the reason for a hold. If any exposure check fails, isolate the preview, stop its container and restore the previous approved edge configuration. Preserve the previous image and records. A preview never authorizes a live switch.

## Environment boundaries

| Input | Staging behavior |
| --- | --- |
| `SITE_ENV` | Build argument and runtime value must both be `staging`. The image records its mode at build time. |
| `LISTEN_HOST`, `PORT` | Container defaults to all interfaces inside its own namespace on port 3000. Restrict the published port to host loopback. |
| `CRM_PUBLIC_READS`, `LEAD_MODE`, `ANALYTICS_MODE` | Leave unset. The staging entry point refuses enabled integrations. No delivery worker runs. |
| Other names in [the blank example](../.env.example) | Leave unset. Do not copy an empty environment file over the image defaults. Browser test and lab options are local tooling settings. |

## Separate production rehearsal

Build a separate candidate with `--build-arg SITE_ENV=production`. For an isolated check, give the offline image test `--env SITE_ENV=production` and the new tag. This checks that no stale preview header survived. Public origin metadata, robots, maps and structured data are checked in the build. The staging proxy always issues a challenge and adds noindex, so it cannot serve the production domain.

A future production edge requires independent review of TLS, the canonical hostname and 301 behavior. Keep private routes protected and uncached. Preserve the application's indexing exceptions for service routes. Limit request sizes and overwrite the real client address at the trusted edge. Keep application secrets in the approved runtime facility. Public verification settings that affect statically generated HTML need a reviewed rebuild. Never put credentials in build arguments.

Production delivery requires an approved private persistent directory outside `/app` on a single host with SQLite WAL support. The web process and the separate `node scripts/lead-worker.ts --watch` process need the same image and directory, owned by the runtime user with mode 0700. Use separate worker monitoring. The image health check is for the web process. Preserve data and queued photos across image changes, restarts and rollback. See the [outbox guide](a9/README.md). These services stay off during this rehearsal.
