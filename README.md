# Anusavary

Private, self-hosted family photo archive. This repository is the Quasar (Vue 3) SPA. The Laravel API lives in [rernvirak-max/anusavary-engine](https://github.com/rernvirak-max/anusavary-engine).

## Requirements

- Node.js 22.12 or newer
- npm
- The Laravel API running locally (Laravel Herd is the expected setup)

## Local setup

1. Copy the environment file and point it at the Herd API:

```bash
cp .env.example .env
```

`.env.example` uses `https://anusavary-engine.test`. Change `QCLI_API_URL` if your Herd site uses another `.test` domain. Do not add a trailing slash.

2. Install and start the SPA:

```bash
npm install
npm run dev
```

The app runs at `http://localhost:9000`.

3. On the API, Sanctum SPA auth needs credentialed cookies:

- `SANCTUM_STATEFUL_DOMAINS` includes `localhost:9000`
- CORS allows `http://localhost:9000` with credentials
- Session cookies work across the SPA origin and the `.test` API origin (`SameSite=None; Secure` if the API is HTTPS)

The SPA calls:

- `GET /sanctum/csrf-cookie`
- `POST /api/login`
- `POST /api/logout`
- `GET /api/me` (user with `role` of `admin`, `member` or `viewer`)

There is no public sign-up page. Accounts are invite-only.

## Scripts

```bash
npm run lint        # format and lint
npm run lint:check  # check only
npm run build       # production SPA in dist/spa
```

## Environment variables

| Name           | Purpose                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `QCLI_API_URL` | Laravel API origin, for example `https://anusavary-engine.test` locally or the Coolify API URL in production. Baked in at build time. |

Quasar only exposes client env vars with the `QCLI_` prefix.

## Deploy

GitHub Actions builds the SPA image and pushes it to `ghcr.io/rernvirak-max/anusavary` with tags `latest` and the short commit SHA. The workflow runs on push to `main` and on manual dispatch. Coolify pulls that image and does not build the app.

The image build arg `QCLI_API_URL` defaults to `https://photos-api.mxlab.site` and is baked in at build time. nginx serves `dist/spa` on port 80, falls unknown paths back to `index.html`, and answers `/` for the Coolify healthcheck.

After a successful push, the workflow calls Coolify only when the repository secrets `COOLIFY_URL` and `COOLIFY_TOKEN` are set. If either secret is missing, the deploy step is skipped.

Keep the API on its own Coolify service. Configure Sanctum stateful domains and CORS for the SPA origin.

## Roles in the UI

- **Admin** sees Family in the account menu.
- **Member** and **Admin** see Upload. On phones the + button opens the photo picker. On desktop, Upload opens a file dialog, and dropping files on the window opens the same upload sheet. New uploads stay Private.
- Upload reads `GET /api/uploads/limits`, creates a batch with `POST /api/upload-batches`, then posts each file to `POST /api/uploads` with `batch_id`. The Photos grid uses paginated `GET /api/photos` and authenticated thumb/web URLs. Processing retry is `POST /api/photos/{uuid}/processing/retry`. Dates, captions, and stories save with `PATCH /api/photos/{uuid}`. A multi-select date uses `POST /api/photos/bulk` with `photo_ids`. `GET /api/photos` also accepts `year` and `decade` overlap filters.
- Sharing uses `PUT /api/photos/{uuid}/sharing` and `PUT /api/albums/{id}/sharing` with `visibility`, `user_ids`, and album `family_permission`. People are picked with `GET /api/users/search`. Album members use `PUT/DELETE /api/albums/{id}/members/{userId}`.
- Family settings load `GET /api/family`. Role changes use `PATCH /api/users/{id}/role`. Invites return a token; revoke uses `POST /api/invitations/{id}/revoke`.
- Trash uses `GET /api/trash`, `POST /api/trash/{uuid}/restore`, and `DELETE /api/trash/{uuid}`. Delete from the viewer or multi-select uses `DELETE /api/photos/{uuid}`. Admin hide and delete use `/api/admin/photos/{uuid}`.
- First sign-in shows a privacy notice that must be accepted with `POST /api/me/accept-privacy`. Invite links open `/invite/{token}` so the person can set a name, email, and password.
- Timeline uses `GET /api/timeline/summary` for year sections and an Undated group. Search uses `q`, `from_year`, `to_year`, `album`, and `scope`.
- Download original uses `GET /api/photos/{uuid}/original?download=1`. Multi-select download uses `POST /api/downloads` and polls `GET /api/downloads/{id}`.
- **Viewer** does not see Upload, Edit, Share, Delete, or Download original. Admin-only Family settings stay hidden from Members and Viewers.

Home is the default landing screen (date strip, featured memory, counts, recent photos, and a dark quick-actions tray). From 900 px up, primary destinations use a centered pill nav (Home, Library, Albums, Shared, Search). Under 900 px the same destinations use a glass bottom dock; Home hides that dock because the tray covers quick actions. Upload, Trash, Family, and account settings stay in the header / profile sheet.
