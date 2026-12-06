// Renders the Wild Flow home page from content/site.json.
// Used by build.js (Cloudflare Pages build) and by the admin API, which
// renders before saving so a broken edit can never reach the live site.

const ICONS = {
  fire: '<path d="M16 4c3 5 8 8 8 15a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 5 3 5 0-4-1-8 1-12z"/>',
  water: '<path d="M3 14c4 0 4-3 8.3-3s4.4 3 8.4 3S24 11 29 11v4c-4 0-4.3 3-8.3 3s-4.4-3-8.4-3S8 18 3 18zm0 7c4 0 4-3 8.3-3s4.4 3 8.4 3S24 18 29 18v4c-4 0-4.3 3-8.3 3s-4.4-3-8.4-3S8 25 3 25z"/>',
  hills: '<path d="M2 27 12 9l5 8 4-5 9 15z"/>',
  home: '<path d="M4 28V14L16 5l12 9v14h-7v-8h-10v8z"/>',
};
export const ICON_NAMES = Object.keys(ICONS);

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const safeUrl = (u) => {
  const s = String(u ?? '').trim();
  return /^(https?:\/\/|mailto:|tel:|#|\/)/i.test(s) ? s : '#';
};

// Plain text with [link text](https://…) links allowed.
const inline = (s) => esc(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,
  (_, text, url) => `<a href="${esc(safeUrl(url.replace(/&amp;/g, '&')))}">${text}</a>`);

// Blank lines split paragraphs.
const paras = (s, indent) => String(s ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `${indent}<p>${inline(p).replace(/\n/g, '<br>')}</p>`).join('\n');

const list = (v) => (Array.isArray(v) ? v : []);
const filled = (v) => list(v).filter((x) => String(x ?? '').trim());

function srcAttrs(photo, sizes) {
  if (!photo || !photo.file || !list(photo.widths).length) throw new Error('A photo is missing');
  if (!/^images\/[a-z0-9/_-]+$/i.test(photo.file)) throw new Error(`Bad photo path: ${photo.file}`);
  const widths = list(photo.widths).map(Number).filter((w) => w > 0).sort((a, b) => a - b);
  const src = [...widths].reverse().find((w) => w <= 1280) ?? widths[0];
  const ext = photo.ext === 'jpg' ? 'jpg' : 'webp';
  const srcset = widths.map((w) => `${photo.file}-${w}.${ext} ${w}w`).join(', ');
  return `src="${esc(photo.file)}-${src}.${ext}"\n         srcset="${esc(srcset)}"\n         sizes="${sizes}" width="${Number(photo.width) || src}" height="${Number(photo.height) || src}"`;
}

const img = (photo, cls, sizes, extra = 'loading="lazy" decoding="async"', alt = true) =>
  `<img${cls ? ` class="${cls}"` : ''} ${srcAttrs(photo, sizes)} ${extra}\n         alt="${alt ? esc(photo.alt) : ''}">`;

function dayPhotos(photos) {
  const p = list(photos).filter((x) => x && x.file);
  if (p.length === 0) return '';
  if (p.length === 1) return '\n            ' + img(p[0], 'stop-photo', '(max-width: 760px) 85vw, 38rem');
  return `\n            <div class="stop-pair">\n              ${img(p[0], '', '(max-width: 760px) 34vw, 15rem')}\n              ${img(p[1], '', '(max-width: 760px) 51vw, 23rem')}\n            </div>`;
}

export function render(c) {
  if (!c || typeof c !== 'object') throw new Error('Content is missing');
  const { hero, invite, band, forYou, balance, weekend, who, quote, guides, pricing, faq, register, links, footer } = c;
  for (const [k, v] of Object.entries({ hero, invite, band, forYou, balance, weekend, who, quote, guides, pricing, faq, register, links, footer })) {
    if (!v || typeof v !== 'object') throw new Error(`Section "${k}" is missing`);
  }
  const places = Number(hero.places) || 12;

  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Wild Women Weekends | Wild Flow</title>
  <meta name="description" content="Small, women-only outdoor retreats in Eryri (Snowdonia) and Mid Wales. Hiking, wild swimming, canoeing, bushcraft and wood-fired saunas, guided by Bex and Emma. Solo-friendly, no more than ${places} women per retreat. Register your interest for future dates.">
  <meta property="og:title" content="Wild Women Weekends with Wild Flow">
  <meta property="og:description" content="Women-only outdoor retreats in Eryri and Mid Wales. Solo-friendly, no more than ${places} women per retreat, guided by Bex and Emma.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,400;0,500;0,600;1,400&family=Young+Serif&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css">
</head>
<body>

<a class="skip" href="#main">Skip to content</a>

<header class="site-header">
  <a class="wordmark" href="#top" aria-label="Wild Flow home">wild flow</a>
  <nav aria-label="Main">
    <ul>
      <li><a href="#for-you">Is it for you?</a></li>
      <li><a href="#weekend">A weekend with us</a></li>
      <li><a href="#pricing">Pricing</a></li>
      <li><a class="nav-cta" href="#register">Register interest</a></li>
    </ul>
  </nav>
</header>

<main id="main">

  <section class="hero" id="top">
    ${img(hero.photo, 'hero-bg', '100vw', 'fetchpriority="high"', false)}
    <svg class="contours" id="contours" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>
    <div class="hero-inner">
      <h1 class="hero-title">
        <span>Wild</span>
        <span>Women</span>
        <span>Weekends</span>
      </h1>
      <div class="hero-foot">
        <p class="hero-lede">${inline(hero.intro)}</p>
        <div class="hero-actions">
          <a class="btn btn-gorse" href="#register">Register your interest</a>
          <a class="btn btn-ghost" href="#weekend">See what a weekend looks like</a>
        </div>
      </div>
      <p class="hero-places"><strong>${places}</strong> women max per retreat</p>
    </div>
  </section>

  <section class="invite">
    <div class="wrap">
      <p class="invite-text">${inline(invite.text)}</p>
      <p class="invite-sub">${inline(invite.subtext)}</p>
    </div>
  </section>

  <figure class="band">
    ${img(band.photo, '', '100vw')}${band.caption ? `\n    <figcaption>${inline(band.caption)}</figcaption>` : ''}
  </figure>

  <section class="for-you" id="for-you">
    <div class="wrap">
      <h2>${inline(forYou.heading)}</h2>
      <ul class="for-you-list">
${filled(forYou.items).map((i) => `        <li>${inline(i)}</li>`).join('\n')}
      </ul>
      <p class="for-you-foot">${inline(forYou.footnote)}</p>
    </div>
  </section>

  <section class="balance">
    <div class="wrap">
      <h2>${inline(balance.heading)}</h2>
      <div class="balance-grid">
${[[balance.leftTitle, balance.leftItems], [balance.rightTitle, balance.rightItems]].map(([t, items]) => `        <div class="balance-col">
          <h3>${inline(t)}</h3>
          <ul>
${filled(items).map((i) => `            <li>${inline(i)}</li>`).join('\n')}
          </ul>
        </div>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="itinerary" id="weekend">
    <div class="wrap">
      <header class="section-head">
        <h2>${inline(weekend.heading)}</h2>
${paras(weekend.intro, '        ')}
      </header>

      <ol class="route">
${list(weekend.days).map((d) => `        <li class="stop">
          <span class="marker" aria-hidden="true">
            <svg viewBox="0 0 32 32">${ICONS[d.icon] || ICONS.hills}</svg>
          </span>
          <div class="stop-body">
            <h3>${inline(d.day)}${d.title ? ` <span>${inline(d.title)}</span>` : ''}</h3>
${paras(d.text, '            ')}${dayPhotos(d.photos)}
          </div>
        </li>`).join('\n')}
      </ol>
    </div>
  </section>

  <section class="who">
    <div class="wrap who-grid">
      <div class="who-main">
        <h2>${inline(who.heading)}</h2>
${paras(who.text, '        ')}
        ${img(who.photo, 'who-photo', '(max-width: 760px) 92vw, 38rem')}${who.quote ? `
        <blockquote class="pull">
          <p>${inline(who.quote)}</p>${who.quoteBy ? `\n          <footer>${inline(who.quoteBy)}</footer>` : ''}
        </blockquote>` : ''}
      </div>
      <dl class="facts">
${list(who.facts).filter((f) => f && (f.label || f.text)).map((f) => `        <div>
          <dt>${inline(f.label)}</dt>
          <dd>${inline(f.text)}</dd>
        </div>`).join('\n')}
      </dl>
    </div>
  </section>
${quote.text ? `
  <figure class="quote">
    <blockquote>
      <p>${inline(quote.text)}</p>
    </blockquote>${quote.by ? `\n    <figcaption>${inline(quote.by)}</figcaption>` : ''}
  </figure>
` : ''}
  <section class="guides" id="guides">
    <div class="wrap">
      <header class="section-head">
        <h2>${inline(guides.heading)}</h2>
${paras(guides.intro, '        ')}
      </header>
      <div class="guides-grid">
${list(guides.people).filter((g) => g && g.name).map((g) => `        <article class="guide">
          <h3>${inline(g.name)}</h3>
${paras(g.bio, '          ')}
        </article>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="pricing" id="pricing">
    <div class="wrap">
      <header class="section-head">
        <h2>${inline(pricing.heading)}</h2>
${paras(pricing.text, '        ')}
      </header>
    </div>
  </section>

  <section class="faq" id="questions">
    <div class="wrap faq-grid">
      <header class="section-head">
        <h2>${inline(faq.heading)}</h2>
${paras(faq.intro, '        ')}
      </header>

      <div class="faq-list">
${list(faq.items).filter((q) => q && q.question).map((q) => `        <details>
          <summary>${inline(q.question)}</summary>
${paras(q.answer, '          ')}
        </details>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="book" id="register">
    ${img(register.photo, 'book-bg', '100vw', 'loading="lazy" decoding="async"', false)}
    <div class="wrap book-inner">
      <h2>${inline(register.heading)}</h2>
${paras(register.text, '      ')}
      <div class="book-actions">
        <a class="btn btn-gorse" href="${esc(safeUrl(links.instagram))}">Message us on Instagram</a>
        <a class="btn btn-ghost" href="${esc(safeUrl(links.facebook))}">Message us on Facebook</a>
      </div>${register.signoff ? `
      <blockquote class="signoff">
        <p>${inline(register.signoff)}</p>${register.signoffBy ? `\n        <footer>${inline(register.signoffBy)}</footer>` : ''}
      </blockquote>` : ''}
    </div>
  </section>

</main>

<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <p class="wordmark wordmark-foot">wild flow</p>
      <p>${inline(footer.tagline)}</p>
    </div>
    <ul class="footer-links">
      <li><a href="${esc(safeUrl(links.instagram))}">Instagram</a></li>
      <li><a href="${esc(safeUrl(links.facebook))}">Facebook</a></li>
    </ul>${links.feedbackForm ? `
    <ul class="footer-links">
      <li><a href="${esc(safeUrl(links.feedbackForm))}">Been on a retreat? Leave feedback</a></li>
    </ul>` : ''}
  </div>
</footer>

<script src="main.js"></script>
</body>
</html>
`;
}
