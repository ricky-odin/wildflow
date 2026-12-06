// GET /api/admin/history            -> { versions: [{ sha, date, by }] }  (newest first)
// GET /api/admin/history?sha=<sha>  -> { content }  (content/site.json as it was at that version)
//
// Used by the admin page's "Go back to an earlier version". Restoring only loads
// the old content into the editor; nothing changes until the owner publishes.

const CONTENT_PATH = 'content/site.json';
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function gh(env, path) {
  const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}${path}`, {
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'wildflow-admin',
    },
  });
  if (!res.ok) throw Object.assign(new Error(`GitHub ${path} failed: ${res.status}`), { status: res.status });
  return res.json();
}

function decodeBase64Utf8(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json({ error: 'Saving is not configured on the server' }, 500);
  const sha = new URL(request.url).searchParams.get('sha');
  try {
    if (sha) {
      if (!/^[0-9a-f]{40}$/.test(sha)) return json({ error: 'Unknown version' }, 400);
      const file = await gh(env, `/contents/${CONTENT_PATH}?ref=${sha}`);
      return json({ content: JSON.parse(decodeBase64Utf8(file.content)) });
    }
    const branch = encodeURIComponent(env.GITHUB_BRANCH || 'main');
    const commits = await gh(env, `/commits?path=${CONTENT_PATH}&sha=${branch}&per_page=20`);
    return json({
      versions: commits.map((c) => {
        const edited = /Edited by (\S+@\S+)/.exec(c.commit.message || '');
        return {
          sha: c.sha,
          date: c.commit.committer?.date || c.commit.author?.date,
          by: edited ? edited[1] : 'Ricky (website code)',
        };
      }),
    });
  } catch (err) {
    console.error(err);
    if (err.status === 404) return json({ error: 'That version could not be found.' }, 404);
    return json({ error: 'Could not load earlier versions. Please try again in a minute.' }, 502);
  }
}
