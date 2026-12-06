// GET  /api/admin/content -> { content, sha }   (latest content/site.json from GitHub)
// PUT  /api/admin/content <- { content, sha, images: [{ path, data }] } -> { commit }
//
// A save becomes one GitHub commit (content + any new photos). Cloudflare Pages
// then rebuilds the site from that commit.
//
// Env vars: GITHUB_TOKEN (secret; fine-grained token, Contents read/write on the repo),
//           GITHUB_REPO (e.g. ricky-odin/wildflow), GITHUB_BRANCH (default main).

import { render } from '../../../site/render.js';

const CONTENT_PATH = 'content/site.json';
const IMAGE_PATH = /^images\/uploads\/[a-z0-9-]{1,80}\.(webp|jpg)$/;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_IMAGES = 40;

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function github(env) {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) throw new Error('Saving is not configured on the server');
  const base = `https://api.github.com/repos/${env.GITHUB_REPO}`;
  return async (path, init = {}) => {
    const res = await fetch(base + path, {
      ...init,
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'wildflow-admin',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (!res.ok) {
      const err = new Error(`GitHub ${init.method || 'GET'} ${path} failed: ${res.status} ${await res.text()}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  };
}

const branchOf = (env) => env.GITHUB_BRANCH || 'main';

function decodeBase64Utf8(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

async function currentContent(gh, env) {
  const file = await gh(`/contents/${CONTENT_PATH}?ref=${encodeURIComponent(branchOf(env))}`);
  return { content: JSON.parse(decodeBase64Utf8(file.content)), sha: file.sha };
}

export async function onRequestGet({ env }) {
  try {
    return json(await currentContent(github(env), env));
  } catch (err) {
    console.error(err);
    return json({ error: 'Could not load the site content. Please try again in a minute.' }, 502);
  }
}

export async function onRequestPut({ request, env, data }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'That save could not be read. Please try again.' }, 400);
  }
  const { content, sha } = body || {};
  const images = Array.isArray(body?.images) ? body.images : [];

  // Refuse anything that would break the page, before touching GitHub.
  try {
    render(content);
  } catch (err) {
    return json({ error: `Something is missing: ${err.message}` }, 400);
  }
  if (images.length > MAX_IMAGES) return json({ error: 'Too many new photos in one save.' }, 400);
  for (const im of images) {
    if (!IMAGE_PATH.test(String(im?.path)) || typeof im.data !== 'string') {
      return json({ error: 'One of the photos could not be saved.' }, 400);
    }
    if (im.data.length * 0.75 > MAX_IMAGE_BYTES) return json({ error: 'One of the photos is too large.' }, 400);
  }
  // Every photo the content points at must exist after this save.
  const newFiles = new Set(images.map((i) => i.path));

  try {
    const gh = github(env);
    const branch = branchOf(env);
    const latest = await currentContent(gh, env);
    if (latest.sha !== sha) {
      return json({ error: 'The site was changed somewhere else since you opened this page. Reload to get the latest version, then make your change again.', conflict: true }, 409);
    }

    const missing = await missingUploads(gh, branch, content, newFiles);
    if (missing.length) return json({ error: `A photo is missing (${missing[0]}). Please choose it again.` }, 400);

    const ref = await gh(`/git/ref/heads/${encodeURIComponent(branch)}`);
    const parent = await gh(`/git/commits/${ref.object.sha}`);

    const tree = [];
    for (const im of images) {
      const blob = await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: im.data, encoding: 'base64' }) });
      tree.push({ path: im.path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    tree.push({ path: CONTENT_PATH, mode: '100644', type: 'blob', content: JSON.stringify(content, null, 2) + '\n' });

    const newTree = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: parent.tree.sha, tree }) });
    const who = data?.user?.email || 'site owner';
    const commit = await gh('/git/commits', {
      method: 'POST',
      body: JSON.stringify({
        message: `Update site content from the admin page\n\nEdited by ${who}`,
        tree: newTree.sha,
        parents: [parent.sha],
      }),
    });
    await gh(`/git/refs/heads/${encodeURIComponent(branch)}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }) });

    const saved = await currentContent(gh, env);
    return json({ commit: commit.sha, sha: saved.sha });
  } catch (err) {
    console.error(err);
    if (err.status === 422) {
      return json({ error: 'The site was changed somewhere else while saving. Reload and try again.', conflict: true }, 409);
    }
    return json({ error: 'Saving failed. Your changes are still on this page, so please try again in a minute.' }, 502);
  }
}

// Uploaded photos referenced by the content that are neither in this save nor already in the repo.
async function missingUploads(gh, branch, content, newFiles) {
  const wanted = new Set();
  (function walk(v) {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === 'object') {
      if (typeof v.file === 'string' && Array.isArray(v.widths) && v.file.startsWith('images/uploads/')) {
        v.widths.forEach((w) => wanted.add(`${v.file}-${w}.${v.ext === 'jpg' ? 'jpg' : 'webp'}`));
      }
      Object.values(v).forEach(walk);
    }
  })(content);
  const need = [...wanted].filter((p) => !newFiles.has(p));
  if (!need.length) return [];
  let existing = new Set();
  try {
    const dir = await gh(`/contents/images/uploads?ref=${encodeURIComponent(branch)}`);
    existing = new Set(dir.map((f) => f.path));
  } catch (err) {
    if (err.status !== 404) throw err;
  }
  return need.filter((p) => !existing.has(p));
}
