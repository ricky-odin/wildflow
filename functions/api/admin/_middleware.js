// Every /api/admin/* request must carry a valid Cloudflare Access login.
// Cloudflare Access sits in front of /admin and /api/admin on the live domain
// and adds a signed JWT; we verify it here too, so the API stays locked even
// when reached by another hostname (e.g. the *.pages.dev address).
//
// Env vars: ACCESS_TEAM_DOMAIN (e.g. wildflow.cloudflareaccess.com),
//           ACCESS_AUD (the Access application's "Application Audience (AUD) Tag"),
//           ADMIN_EMAILS (optional, comma-separated allowlist).

let certCache = { at: 0, keys: [] };

const b64urlToBytes = (s) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '='));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};
const b64urlJson = (s) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));

async function accessKeys(team) {
  if (Date.now() - certCache.at < 10 * 60 * 1000 && certCache.keys.length) return certCache.keys;
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error('Could not fetch Access certificates');
  certCache = { at: Date.now(), keys: (await res.json()).keys || [] };
  return certCache.keys;
}

export async function verifyAccessJwt(token, env) {
  const team = String(env.ACCESS_TEAM_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!team || !env.ACCESS_AUD) throw new Error('Login is not configured on the server');
  const [h, p, sig] = String(token || '').split('.');
  if (!h || !p || !sig) throw new Error('Not signed in');
  const header = b64urlJson(h);
  const payload = b64urlJson(p);
  if (header.alg !== 'RS256') throw new Error('Unexpected token');
  const jwk = (await accessKeys(team)).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('Unknown signing key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(sig), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new Error('Bad signature');
  const now = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.ACCESS_AUD)) throw new Error('Wrong audience');
  if (payload.iss !== `https://${team}`) throw new Error('Wrong issuer');
  if (!payload.exp || payload.exp < now) throw new Error('Login expired');
  if (payload.nbf && payload.nbf > now + 60) throw new Error('Token not yet valid');
  const email = String(payload.email || '').toLowerCase();
  const allow = String(env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (allow.length && !allow.includes(email)) throw new Error('This email is not allowed to edit the site');
  return { email };
}

export async function onRequest(ctx) {
  try {
    const token = ctx.request.headers.get('Cf-Access-Jwt-Assertion');
    ctx.data.user = await verifyAccessJwt(token, ctx.env);
  } catch (err) {
    return Response.json({ error: err.message || 'Not signed in' }, { status: 401 });
  }
  return ctx.next();
}
