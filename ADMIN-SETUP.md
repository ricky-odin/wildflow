# Owner editing (`/admin`)

The page is generated from **`content/site.json`** by `site/render.js`.
Don't edit HTML for copy changes: edit the JSON, or use `/admin`.

```
content/site.json          all words, photos and links
site/render.js             the page template (layout lives here)
build.js                   npm run build -> dist/
admin/                     the owner's editing page (/admin)
functions/api/admin/       save API (Cloudflare Pages Functions)
images/uploads/            photos the owner uploads
```

How a save works: owner signs in with an emailed code (Cloudflare Access) →
edits the form → **Save** sends the content and new photos to
`/api/admin/content` → the function checks the login, renders the page to make
sure nothing is broken, and makes **one GitHub commit** → Cloudflare Pages
rebuilds → the admin page shows "Your changes are live" once `/version.txt`
matches the new commit. Every save is a commit, so any change can be reverted.

Photos are resized in the owner's browser to 600/1200/2000 px WebP (JPEG on
Safari) before upload, so the original files never leave their device.

## One-time setup

Do these **before merging** this branch to `main`, otherwise the live site
will fail to deploy (the root `index.html` is now generated).

### 1. Cloudflare Pages build settings
Workers & Pages → *wildflow* → Settings → Build:
- Build command: `npm run build`
- Build output directory: `dist`

(The project must be connected to the GitHub repo, so commits trigger deploys.)

### 2. GitHub token (lets the site save changes)
GitHub → Settings → Developer settings → Fine-grained tokens → Generate:
- Repository access: only `ricky-odin/wildflow`
- Permissions: **Contents: Read and write** (nothing else)
- Expiry: the longest you're comfortable with. Put a reminder in your calendar to renew it.

### 3. Cloudflare Access (the owner's login)
Zero Trust → Access → Applications → Add → **Self-hosted**:
- Name: `Wild Flow admin`
- Add **two** destinations on the live domain: path `admin` and path `api/admin`
- Session duration: e.g. 1 month (so the owner rarely has to log in)
- Policy: Action **Allow**, Include → **Emails** → the owner's email (and yours)
- Login method: **One-time PIN** (emails a code, so no password needed)

Afterwards, open the application and copy its **Application Audience (AUD) Tag**.
Your team domain is under Zero Trust → Settings → Custom pages
(`<team>.cloudflareaccess.com`).

### 4. Environment variables
Workers & Pages → *wildflow* → Settings → Variables and secrets (Production):

| Name | Value |
|---|---|
| `GITHUB_TOKEN` (encrypt it) | token from step 2 |
| `GITHUB_REPO` | `ricky-odin/wildflow` |
| `GITHUB_BRANCH` | `main` |
| `ACCESS_TEAM_DOMAIN` | `<team>.cloudflareaccess.com` |
| `ACCESS_AUD` | AUD tag from step 3 |
| `ADMIN_EMAILS` | owner's email, yours (comma-separated) |

The API checks the Access login itself, so it stays locked even on the
`*.pages.dev` address where Access isn't in front.

### 5. Merge and try it
Merge to `main`, wait for the deploy, then visit `https://<your-domain>/admin`.

## Working on the site yourself
- `npm run build` then serve `dist/` to preview.
- Pull before you edit: the owner's saves land on `main` as commits.
- If you and the owner both change `content/site.json`, the admin refuses to
  overwrite and asks them to reload. Nothing gets silently lost.
- Layout and styling changes go in `site/render.js` and `styles.css`.
