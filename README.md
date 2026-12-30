# Treehole Mailbox Frontend

> **This branch (`treehole-readonly`) is a read-only viewer for the self-hosted
> `treehole-mailbox-backend`. Do not use it as a general-purpose mail client.**
>
> - It cannot send, reply, forward, or manage drafts.
> - It has no Workers / Durable Objects backend, no AI agent, and no MCP endpoint.
> - It only reads from `treehole-mailbox-backend`'s API and expects nginx (or
>   the Vite dev proxy) to inject the read token.
>
> Upstream project: [`cloudflare/agentic-inbox`](https://github.com/cloudflare/agentic-inbox)
> (Apache-2.0). This fork keeps the mailbox UI and replaces the backend with a
> receive-only treehole API.

## What changed from upstream

- **Removed** sending: compose, reply, reply-all, forward, drafts, SMTP/Email
  Service bindings, and the send routes.
- **Removed** the Workers backend (`workers/`), Durable Objects, R2/D1 bindings,
  AI agent, MCP, and mailbox settings.
- **Removed** threads, moving between folders, and draft handling.
- Converted the app from SSR to a static SPA (`ssr: false`), ready to serve from
  nginx.
- Reworked folders to be the backend's operator-managed categories. `inbox`
  means all categories; `uncategorized` is the fallback.
- Adapted the API client to `treehole-mailbox-backend`.
- Added English / Chinese UI (lightweight built-in i18n, no runtime dependency).
- Added an OBS browser-source view for the latest (or a specific) submission's
  mail headers.

## Requirements

- Node.js 20+
- A running `treehole-mailbox-backend` (default `http://127.0.0.1:8787`)

## Development

```bash
npm install
# If the backend has TREEHOLE_READ_TOKEN set:
TREEHOLE_READ_TOKEN=... npm run dev
```

Vite proxies `/api` to `http://127.0.0.1:8787` and adds the `Authorization`
header when `TREEHOLE_READ_TOKEN` is present. The API client always talks to the
same-origin `/api/v1` prefix, so the browser never needs the token.

Typecheck and build:

```bash
npm run typecheck
npm run build
```

The static output is in `build/client/`.

## Deployment

Copy the contents of `build/client/` to the web root and let nginx serve the
SPA fallback:

```nginx
server {
    listen 80;
    server_name <internal-host>;

    root /var/www/<internal-host>;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8787;
        # The read token stays on the server side.
        proxy_set_header Authorization "Bearer <read-token>";
        include snippets/reverseproxy/proxy-http.conf;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Notes:

- The backend's read API expects `Authorization: Bearer <TREEHOLE_READ_TOKEN>`.
  Inject it at the reverse proxy so `<img>` and attachment requests also work;
  browser fetch headers would not cover those.
- Never commit real tokens, hostnames, or server paths to this repository.
- The public submission endpoint belongs to the backend's own nginx
  configuration; this frontend is only for the internal read view.

## i18n

- Languages: English and Simplified Chinese.
- The first visit follows the browser language; the choice is stored in
  `localStorage` under `treehole.locale`.
- Switch languages from the button in the top-right of the mailbox header.

## OBS view

- `/obs` — latest submission, refreshed every 5 seconds by default.
- `/obs/<email-id>` — headers of one specific submission.
- `/obs?refresh=10` — change the poll interval in seconds (2–60).

The view renders a dark header card with From, To, Subject, Date, Message-ID,
category, received time, and collapsible raw headers. The page background is
transparent (`html.obs-mode`, `body.obs-mode`), so it can be composited over an
OBS scene. SPA fallback (`try_files ... /index.html`) is required for `/obs`.

## API routes used

| Method | Path | Use |
| --- | --- | --- |
| `GET` | `/api/v1/mailboxes` | mailbox list |
| `GET` | `/api/v1/mailboxes/:id/folders` | categories |
| `GET` | `/api/v1/mailboxes/:id/emails` | list / search |
| `GET` | `/api/v1/mailboxes/:id/emails/:emailId` | detail |
| `PUT` | `/api/v1/mailboxes/:id/emails/:emailId` | read / star flags |
| `DELETE` | `/api/v1/mailboxes/:id/emails/:emailId` | soft delete |
| `GET` | `/api/v1/mailboxes/:id/emails/:emailId/headers` | OBS headers |
| `GET` | `/api/v1/mailboxes/:id/emails/:emailId/attachments/:attachmentId` | attachments |

The backend is receive-only; this app has no send endpoints.

## License

Apache-2.0. Derived from [`cloudflare/agentic-inbox`](https://github.com/cloudflare/agentic-inbox),
which is also Apache-2.0. See [`LICENSE`](LICENSE).
