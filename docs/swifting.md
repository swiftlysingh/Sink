# swifti.ng deployment

This fork serves the private link manager at `https://links.swifti.ng/`. Public links use `https://swifti.ng/<slug>`, with the portfolio Worker forwarding public requests through a `SHORTLINKS` service binding to `swifting-links`.

## Configure and deploy

Follow [the Workers deployment guide](./deployment/workers.md) to create a new D1 database and KV namespace. Use a separate Analytics Engine dataset. Resource IDs in the tracked Wrangler configuration are local placeholders, not production resources to reuse.

Before the first deployment, create the hostname-wide Access application described below. The deployment attaches `links.swifti.ng` immediately, so its protection and the corresponding runtime identity settings must already be in place.

Set these values in both Workers Builds and the Worker runtime:

```ini
NUXT_PUBLIC_SHORT_LINK_ORIGIN=https://swifti.ng
NUXT_PUBLIC_PREVIEW_MODE=
NUXT_PUBLIC_HOME_URL=
NUXT_PUBLIC_LINK_PROXY_ENABLED=false
```

Set these runtime values:

```ini
NUXT_REDIRECT_STATUS_CODE=302
NUXT_REDIRECT_NO_STORE=true
NUXT_DISABLE_BOT_ACCESS_LOG=true
NUXT_CF_ACCESS_TEAM_DOMAIN=https://YOUR-TEAM.cloudflareaccess.com
NUXT_CF_ACCESS_AUD=YOUR-APPLICATION-AUDIENCE
```

Store `NUXT_SITE_TOKEN` as a strong encrypted secret. Enable built-in analytics with the `ANALYTICS` binding, the Cloudflare account ID, and an encrypted API token restricted to Account Analytics Read for that account. R2 backups are optional; keep portable exports if R2 is not configured.

Cloudflare requires account-level Analytics Engine activation before accepting its binding. Until activated, remove `analytics_engine_datasets` from the generated deployment configuration and leave `NUXT_CF_ACCOUNT_ID` and `NUXT_CF_API_TOKEN` unset. Links still work; clicks are not recorded during that period.

The Worker configuration uses the name `swifting-links`, attaches `links.swifti.ng`, and disables `workers.dev` and preview URLs. Deployment also applies remote D1 migrations. Review the generated deployment configuration before running `pnpm deploy:worker`.

## Cloudflare Access

Create an Access application for the entire `links.swifti.ng` hostname before publishing the Worker. Allow the owner's exact email with a browser sign-in policy. Add a Service Auth policy accepting only explicitly approved agent service credentials. Leave the Access cookie path unrestricted.

Sink verifies the Access identity before accepting API or MCP requests. Each agent sends its own `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers. Service identities have full administrator permissions, including permanent deletion. Revoke or rotate individual credentials in Access; keep them in the client's secret storage.

## MCP and REST

An HTTP MCP client with custom-header support connects to:

```text
https://links.swifti.ng/api/mcp
```

Send the two Access service headers with every request. Sink exposes its existing create, search, update, delete, and analytics tools. REST clients use the same Access credentials, including for `POST /api/link/create`. API and MCP responses use `https://swifti.ng` for their `shortLink` value.

Keep management requests on the private hostname. The public portfolio bridge must never forward API paths or administrative credentials. Published slugs must not collide with portfolio routes such as `resume`, `admin`, `api`, `dashboard`, and `links`.

## Upstream updates

Keep `upstream` pointed at `miantiao-me/Sink`. The custom changes cover the dashboard root, public shortlink origin, and Worker deployment settings. Run lint, type checks, a production build, and tests after upstream updates. Exercise copy, QR generation, the public redirect bridge, and MCP before deploying.

Click analytics is built in. PostHog forwarding is deferred; Sink's signed webhooks provide an integration point, but delivery is best effort without retries.
