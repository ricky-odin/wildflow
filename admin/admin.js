// Wild Flow site editor. Loads content/site.json through /api/admin/content,
// builds a form from SECTIONS, and saves everything (plus new photos) in one go.

const PARA_HELP = 'Leave an empty line to start a new paragraph.';

const SECTIONS = [
  {
    title: 'Top of the page', hint: 'The big photo, the opening words and group size',
    fields: [
      { path: 'hero.photo', type: 'photo', label: 'Main photo', noAlt: true, help: 'Sits behind the “Wild Women Weekends” title. Wide (landscape) photos work best.' },
      { path: 'hero.intro', type: 'textarea', label: 'Opening words', rows: 3 },
      { path: 'hero.places', type: 'number', label: 'Most women per retreat', help: 'Shown as “12 women max per retreat”.' },
    ],
  },
  {
    title: 'Introduction', hint: 'The invitation under the main photo',
    fields: [
      { path: 'invite.text', type: 'textarea', label: 'Main paragraph (large text)', rows: 4 },
      { path: 'invite.subtext', type: 'textarea', label: 'Second paragraph', rows: 3 },
    ],
  },
  {
    title: 'Full-width photo', hint: 'The wide photo after the introduction',
    fields: [
      { path: 'band.photo', type: 'photo', label: 'Photo' },
      { path: 'band.caption', type: 'text', label: 'Caption', help: 'Small text under the photo. Leave empty for none.' },
    ],
  },
  {
    title: 'Is it for you?', hint: '“This might be for you if…” list',
    fields: [
      { path: 'forYou.heading', type: 'text', label: 'Heading' },
      { path: 'forYou.items', type: 'strings', label: 'Points', addLabel: 'Add a point' },
      { path: 'forYou.footnote', type: 'textarea', label: 'Closing line', rows: 2 },
    ],
  },
  {
    title: 'Two halves', hint: '“Getting out” and “Slowing down” lists',
    fields: [
      { path: 'balance.heading', type: 'text', label: 'Heading' },
      { path: 'balance.leftTitle', type: 'text', label: 'First list title' },
      { path: 'balance.leftItems', type: 'strings', label: 'First list', addLabel: 'Add an activity' },
      { path: 'balance.rightTitle', type: 'text', label: 'Second list title' },
      { path: 'balance.rightItems', type: 'strings', label: 'Second list', addLabel: 'Add an activity' },
    ],
  },
  {
    title: 'A weekend with us', hint: 'The day-by-day itinerary and its photos',
    fields: [
      { path: 'weekend.heading', type: 'text', label: 'Heading' },
      { path: 'weekend.intro', type: 'textarea', label: 'Introduction', rows: 3, help: PARA_HELP },
      {
        path: 'weekend.days', type: 'list', label: 'Days', addLabel: 'Add a day',
        itemTitle: (d) => d.day || 'New day',
        newItem: () => ({ day: '', title: '', icon: 'hills', text: '', photos: [] }),
        fields: [
          { path: 'day', type: 'text', label: 'Day', help: 'For example “Friday”.' },
          { path: 'title', type: 'text', label: 'Short title', help: 'For example “On the water”.' },
          { path: 'icon', type: 'select', label: 'Little icon', options: [['fire', 'Campfire'], ['water', 'Water'], ['hills', 'Hills'], ['home', 'House']] },
          { path: 'text', type: 'textarea', label: 'What happens', rows: 4, help: PARA_HELP },
          { path: 'photos', type: 'photos', label: 'Photos', max: 2, help: 'None, one (shown wide) or two (shown side by side; a tall photo works best first).' },
        ],
      },
    ],
  },
  {
    title: 'Come on your own', hint: 'Solo travellers, a photo, a guest quote and quick facts',
    fields: [
      { path: 'who.heading', type: 'text', label: 'Heading' },
      { path: 'who.text', type: 'textarea', label: 'Text', rows: 6, help: PARA_HELP },
      { path: 'who.photo', type: 'photo', label: 'Photo' },
      { path: 'who.quote', type: 'textarea', label: 'Guest quote', rows: 2, help: 'Leave empty to hide the quote.' },
      { path: 'who.quoteBy', type: 'text', label: 'Who said it' },
      {
        path: 'who.facts', type: 'list', label: 'Quick facts', addLabel: 'Add a fact',
        itemTitle: (f) => f.label || 'New fact',
        newItem: () => ({ label: '', text: '' }),
        fields: [
          { path: 'label', type: 'text', label: 'Label', help: 'For example “Where”.' },
          { path: 'text', type: 'textarea', label: 'Text', rows: 2 },
        ],
      },
    ],
  },
  {
    title: 'Big guest quote', hint: 'The large quote between sections',
    fields: [
      { path: 'quote.text', type: 'textarea', label: 'Quote', rows: 2, help: 'Leave empty to hide it.' },
      { path: 'quote.by', type: 'text', label: 'Who said it' },
    ],
  },
  {
    title: 'Meet the guides', hint: 'About Bex and Emma',
    fields: [
      { path: 'guides.heading', type: 'text', label: 'Heading' },
      { path: 'guides.intro', type: 'textarea', label: 'Introduction', rows: 3, help: PARA_HELP },
      {
        path: 'guides.people', type: 'list', label: 'Guides', addLabel: 'Add a guide',
        itemTitle: (g) => g.name || 'New guide',
        newItem: () => ({ name: '', bio: '' }),
        fields: [
          { path: 'name', type: 'text', label: 'Name' },
          { path: 'bio', type: 'textarea', label: 'About them', rows: 6, help: PARA_HELP },
        ],
      },
    ],
  },
  {
    title: 'Pricing', hint: 'Deposits and funded places',
    fields: [
      { path: 'pricing.heading', type: 'text', label: 'Heading' },
      { path: 'pricing.text', type: 'textarea', label: 'Text', rows: 4, help: 'To link to the “Register your interest” section, write [your words](#register).' },
    ],
  },
  {
    title: 'Questions (FAQ)', hint: 'Add, change, reorder or remove questions',
    fields: [
      { path: 'faq.heading', type: 'text', label: 'Heading' },
      { path: 'faq.intro', type: 'textarea', label: 'Introduction', rows: 2 },
      {
        path: 'faq.items', type: 'list', label: 'Questions', addLabel: 'Add a question',
        itemTitle: (q) => q.question || 'New question',
        newItem: () => ({ question: '', answer: '' }),
        fields: [
          { path: 'question', type: 'text', label: 'Question' },
          { path: 'answer', type: 'textarea', label: 'Answer', rows: 4, help: PARA_HELP },
        ],
      },
    ],
  },
  {
    title: 'Register your interest', hint: 'The final section and its photo',
    fields: [
      { path: 'register.heading', type: 'text', label: 'Heading' },
      { path: 'register.text', type: 'textarea', label: 'Text', rows: 4, help: PARA_HELP },
      { path: 'register.photo', type: 'photo', label: 'Background photo', noAlt: true, help: 'Shown faintly behind this section.' },
      { path: 'register.signoff', type: 'textarea', label: 'Sign-off message', rows: 2 },
      { path: 'register.signoffBy', type: 'text', label: 'Signed by' },
    ],
  },
  {
    title: 'Links and footer', hint: 'Instagram, Facebook and the feedback form',
    fields: [
      { path: 'links.instagram', type: 'url', label: 'Instagram link' },
      { path: 'links.facebook', type: 'url', label: 'Facebook link' },
      { path: 'links.feedbackForm', type: 'url', label: 'Feedback form link', help: 'Leave empty to hide the feedback link.' },
      { path: 'footer.tagline', type: 'text', label: 'Footer line' },
    ],
  },
];

// ---------- state ----------
const state = { content: null, sha: null, dirty: false, saving: false };
const pendingFiles = new Map(); // repo path -> base64 data
const previews = new Map();     // photo.file -> object URL

const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  for (const k of kids.flat()) if (k != null) n.append(k);
  return n;
};
let uid = 0;
const nextId = () => `f${++uid}`;

const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setPath(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => (o[k] ??= {}), obj);
  target[last] = value;
}

function markDirty() {
  recordUndo();
  afterChange();
}

// Called after any change to state.content (typing, undo, restoring a version).
function afterChange() {
  updateUndoButtons();
  if (!state.saving && JSON.stringify(state.content) === state.publishedJson) {
    // Back to exactly what's on the website: nothing to publish.
    state.dirty = false;
    clearTimeout(draftTimer);
    draftTimer = null;
    draftDelete();
    setStatus('No changes. The website is up to date.');
    $('#save').disabled = true;
    return;
  }
  state.dirty = true;
  if (!state.saving) {
    setStatus('Saving your draft on this device…', 'dirty');
    $('#save').disabled = false;
  }
  scheduleDraftSave();
}

// ---------- undo / redo ----------
// Snapshots of the whole content. A burst of typing (no pause over a second)
// counts as one step, so Undo takes back a sentence rather than a letter.
const undo = { past: [], future: [], base: null, burst: null };

function resetUndo() {
  clearTimeout(undo.burst);
  Object.assign(undo, { past: [], future: [], base: JSON.stringify(state.content), burst: null });
  updateUndoButtons();
}

function recordUndo() {
  if (!undo.burst) {
    undo.past.push(undo.base);
    if (undo.past.length > 200) undo.past.shift();
    undo.future = [];
  }
  clearTimeout(undo.burst);
  undo.burst = setTimeout(settleUndo, 1000);
}

function settleUndo() {
  clearTimeout(undo.burst);
  undo.burst = null;
  undo.base = JSON.stringify(state.content);
}

// Replace everything at once (e.g. an earlier version) as one undoable step.
function replaceContent(content) {
  settleUndo();
  undo.past.push(undo.base);
  undo.future = [];
  state.content = content;
  undo.base = JSON.stringify(content);
  rebuildForm();
  afterChange();
}

function stepUndo(back) {
  settleUndo();
  const from = back ? undo.past : undo.future;
  const to = back ? undo.future : undo.past;
  if (!from.length) return;
  to.push(undo.base);
  undo.base = from.pop();
  state.content = JSON.parse(undo.base);
  rebuildForm();
  afterChange();
}

function updateUndoButtons() {
  $('#undo').disabled = !undo.past.length;
  $('#redo').disabled = !undo.future.length;
}

// ---------- drafts (kept on this device until published) ----------
// IndexedDB rather than localStorage so photos (a few MB) fit too.
const DRAFT_DB = 'wildflow-admin';
const DRAFT_STORE = 'drafts';
const DRAFT_KEY = 'current';
let draftTimer = null;
let draftsWork = true;

function draftDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DRAFT_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DRAFT_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function draftOp(mode, fn) {
  const db = await draftDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(DRAFT_STORE, mode);
      const req = fn(tx.objectStore(DRAFT_STORE));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
const draftGet = () => draftOp('readonly', (s) => s.get(DRAFT_KEY)).catch(() => null);
const draftDelete = () => draftOp('readwrite', (s) => s.delete(DRAFT_KEY)).catch(() => {});

function scheduleDraftSave() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(writeDraft, 600);
}

async function writeDraft() {
  clearTimeout(draftTimer);
  draftTimer = null;
  if (!state.dirty || !state.content) return;
  const used = usedUploads(state.content);
  const files = Object.fromEntries([...pendingFiles].filter(([p]) => used.has(p)));
  try {
    await draftOp('readwrite', (s) => s.put({ content: state.content, baseSha: state.sha, files, savedAt: Date.now() }, DRAFT_KEY));
    draftsWork = true;
  } catch {
    draftsWork = false;
  }
  if (!state.saving && state.dirty) showDraftStatus();
}

function showDraftStatus(savedAt = Date.now()) {
  const when = new Date(savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  setStatus(draftsWork
    ? `Draft saved on this device at ${when}. Not on the website yet.`
    : 'You have changes that aren’t on the website yet. Publish before closing this page.', 'dirty');
}

const fmtWhen = (t) => new Date(t).toLocaleString([], { weekday: 'long', hour: '2-digit', minute: '2-digit' });

function setStatus(html, kind = '') {
  $('#save-status').innerHTML = html;
  $('#savebar').className = `savebar ${kind}`;
}

// ---------- fields ----------
function fieldWrap(def, id, control) {
  return el('div', { className: 'field' },
    el('label', { htmlFor: id, textContent: def.label }),
    def.help ? el('p', { className: 'help', textContent: def.help }) : null,
    control);
}

function renderField(obj, def) {
  const id = nextId();
  const value = getPath(obj, def.path);
  switch (def.type) {
    case 'text':
    case 'url': {
      const input = el('input', { id, type: def.type === 'url' ? 'url' : 'text', value: value ?? '' });
      if (def.type === 'url') input.placeholder = 'https://…';
      input.addEventListener('input', () => { setPath(obj, def.path, input.value); markDirty(); });
      return fieldWrap(def, id, input);
    }
    case 'textarea': {
      const ta = el('textarea', { id, rows: def.rows || 3, value: value ?? '' });
      ta.addEventListener('input', () => { setPath(obj, def.path, ta.value); markDirty(); });
      return fieldWrap(def, id, ta);
    }
    case 'number': {
      const input = el('input', { id, type: 'number', min: 1, max: 99, value: value ?? '' });
      input.addEventListener('input', () => { setPath(obj, def.path, Number(input.value) || ''); markDirty(); });
      return fieldWrap(def, id, input);
    }
    case 'select': {
      const sel = el('select', { id }, def.options.map(([v, label]) => el('option', { value: v, textContent: label, selected: v === value })));
      sel.addEventListener('change', () => { setPath(obj, def.path, sel.value); markDirty(); });
      return fieldWrap(def, id, sel);
    }
    case 'photo':
      return el('div', { className: 'field' },
        el('p', { className: 'label', textContent: def.label }),
        def.help ? el('p', { className: 'help', textContent: def.help }) : null,
        photoEditor(value, def, (photo) => setPath(obj, def.path, photo)));
    case 'strings':
      if (!Array.isArray(value)) setPath(obj, def.path, []);
      return listField(def, getPath(obj, def.path), {
        renderItem: (arr, i) => {
          const input = el('input', { type: 'text', value: arr[i] ?? '', ariaLabel: `${def.label} ${i + 1}` });
          input.addEventListener('input', () => { arr[i] = input.value; markDirty(); });
          return input;
        },
        inline: true,
        newItem: () => '',
      });
    case 'list':
      if (!Array.isArray(value)) setPath(obj, def.path, []);
      return listField(def, getPath(obj, def.path), {
        renderItem: (arr, i) => el('div', {}, def.fields.map((f) => renderField(arr[i], f))),
        title: (item) => def.itemTitle(item),
        newItem: def.newItem,
      });
    case 'photos':
      if (!Array.isArray(value)) setPath(obj, def.path, []);
      return photosField(def, getPath(obj, def.path));
    default:
      throw new Error(`Unknown field type ${def.type}`);
  }
}

// A list with move up / move down / remove, rebuilt in place on every change.
function listField(def, arr, { renderItem, title, newItem, inline }) {
  const box = el('div', { className: 'list' });
  const wrap = el('div', { className: 'field' },
    el('p', { className: 'label', textContent: def.label }),
    def.help ? el('p', { className: 'help', textContent: def.help }) : null,
    box);

  const tools = (i) => {
    const up = el('button', { type: 'button', className: 'btn-small', textContent: '↑', title: 'Move up', disabled: i === 0 });
    const down = el('button', { type: 'button', className: 'btn-small', textContent: '↓', title: 'Move down', disabled: i === arr.length - 1 });
    const del = el('button', { type: 'button', className: 'btn-small danger', textContent: 'Remove' });
    up.setAttribute('aria-label', 'Move up');
    down.setAttribute('aria-label', 'Move down');
    up.onclick = () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; markDirty(); draw(); };
    down.onclick = () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; markDirty(); draw(); };
    del.onclick = () => {
      const name = title ? `“${title(arr[i])}”` : 'this';
      if (!inline && !confirm(`Remove ${name}?`)) return;
      arr.splice(i, 1); markDirty(); draw();
    };
    return el('div', { className: 'item-tools' }, up, down, del);
  };

  function draw() {
    box.replaceChildren(...arr.map((_, i) => inline
      ? el('div', { className: 'row' }, renderItem(arr, i), tools(i))
      : el('div', { className: 'item' },
          el('div', { className: 'item-head' }, el('span', { className: 'item-title', textContent: `${i + 1}. ${title(arr[i])}` }), tools(i)),
          renderItem(arr, i))));
  }
  draw();

  const add = el('button', { type: 'button', className: 'btn-add', textContent: `+ ${def.addLabel}` });
  add.onclick = () => {
    arr.push(newItem()); markDirty(); draw();
    const items = box.children;
    items[items.length - 1]?.querySelector('input, textarea')?.focus();
  };
  wrap.append(add);
  return wrap;
}

// ---------- photos ----------
function thumbUrl(photo) {
  if (!photo?.file) return '';
  if (previews.has(photo.file)) return previews.get(photo.file);
  const w = Math.min(...photo.widths);
  return `/${photo.file}-${w}.${photo.ext === 'jpg' ? 'jpg' : 'webp'}`;
}

function photoEditor(photo, def, onChange, extraTools) {
  const img = el('img', { className: 'photo-thumb', alt: '', src: thumbUrl(photo) });
  const msg = el('p', { className: 'busy' });
  const file = el('input', { type: 'file', accept: 'image/*' });
  const choose = el('label', { className: 'btn-small btn-file' }, 'Choose a different photo', file);
  const altId = nextId();
  const alt = el('textarea', { id: altId, rows: 2, value: photo?.alt ?? '' });
  alt.addEventListener('input', () => { if (photo) { photo.alt = alt.value; markDirty(); } });

  file.addEventListener('change', async () => {
    const f = file.files[0];
    if (!f) return;
    msg.className = 'busy'; msg.textContent = 'Preparing photo…';
    try {
      const next = await preparePhoto(f);
      next.alt = '';
      photo = next;
      onChange(next);
      img.src = thumbUrl(next);
      alt.value = '';
      msg.className = 'badge';
      msg.textContent = def.noAlt ? 'New photo ready. Save to publish it.' : 'New photo ready. Please describe it below, then save.';
      markDirty();
      if (!def.noAlt) alt.focus();
    } catch (err) {
      msg.className = 'busy';
      msg.textContent = err.message;
    }
    file.value = '';
  });

  const actions = el('div', { className: 'photo-actions' }, el('div', { className: 'item-tools' }, choose, extraTools), msg);
  if (!def.noAlt) {
    actions.append(el('div', {},
      el('label', { htmlFor: altId, textContent: 'Describe the photo' }),
      el('p', { className: 'help', textContent: 'For people who can’t see it, for example “Women paddling canoes across the lake”.' }),
      alt));
  }
  return el('div', { className: 'photo' }, img, actions);
}

function photosField(def, arr) {
  const box = el('div', { className: 'list' });
  const add = el('label', { className: 'btn-add btn-file' }, '+ Add a photo');
  const input = el('input', { type: 'file', accept: 'image/*' });
  add.append(input);
  const msg = el('p', { className: 'busy' });

  function draw() {
    box.replaceChildren(...arr.map((p, i) => {
      const remove = el('button', { type: 'button', className: 'btn-small danger', textContent: 'Remove photo' });
      remove.onclick = () => { if (confirm('Remove this photo?')) { arr.splice(i, 1); markDirty(); draw(); } };
      const tools = [remove];
      if (arr.length > 1) {
        const swap = el('button', { type: 'button', className: 'btn-small', textContent: i === 0 ? 'Move right →' : '← Move left' });
        swap.onclick = () => { arr.reverse(); markDirty(); draw(); };
        tools.unshift(swap);
      }
      return el('div', { className: 'item' }, photoEditor(p, def, (np) => { arr[i] = np; }, tools));
    }));
    add.hidden = arr.length >= def.max;
  }

  input.addEventListener('change', async () => {
    const f = input.files[0];
    if (!f) return;
    msg.textContent = 'Preparing photo…';
    try {
      const p = await preparePhoto(f);
      p.alt = '';
      arr.push(p);
      msg.textContent = 'New photo ready. Please describe it, then save.';
      markDirty();
      draw();
    } catch (err) {
      msg.textContent = err.message;
    }
    input.value = '';
  });

  draw();
  return el('div', { className: 'field' },
    el('p', { className: 'label', textContent: def.label }),
    def.help ? el('p', { className: 'help', textContent: def.help }) : null,
    box, add, msg);
}

// Resize in the browser to the sizes the site uses, as WebP (JPEG where the
// browser can't make WebP, e.g. Safari). Originals never leave the device.
const TARGET_WIDTHS = [600, 1200, 2000];

async function preparePhoto(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Sorry, that file couldn’t be opened. Please choose a JPEG or PNG photo.');
  }
  const W = bitmap.width, H = bitmap.height;
  if (W < 400) throw new Error('That photo is too small. Please choose a larger one.');
  let widths = TARGET_WIDTHS.filter((w) => w <= W);
  if (!widths.length) widths = [W];

  const base = (file.name.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'photo')
    + '-' + Date.now().toString(36);
  // Safari can't encode WebP; it silently returns PNG, so check once and use JPEG there.
  const probe = el('canvas', { width: 2, height: 2 });
  const ext = probe.toDataURL('image/webp').startsWith('data:image/webp') ? 'webp' : 'jpg';
  const type = ext === 'webp' ? 'image/webp' : 'image/jpeg';
  const path = `images/uploads/${base}`;
  let biggest;
  for (const w of widths) {
    const h = Math.round((H * w) / W);
    const canvas = el('canvas', { width: w, height: h });
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob = await toBlob(canvas, type, ext === 'webp' ? 0.82 : 0.85);
    if (!blob) throw new Error('Sorry, that photo couldn’t be prepared. Please try another.');
    pendingFiles.set(`${path}-${w}.${ext}`, await toBase64(blob));
    biggest = { w, h, blob };
  }
  bitmap.close?.();
  previews.set(path, URL.createObjectURL(biggest.blob));
  const photo = { file: path, widths, width: biggest.w, height: biggest.h };
  if (ext === 'jpg') photo.ext = 'jpg';
  return photo;
}

const toBlob = (canvas, type, q) => new Promise((res) => canvas.toBlob(res, type, q));
const toBase64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1]);
  r.onerror = rej;
  r.readAsDataURL(blob);
});

// Paths of uploaded files still used by the content.
function usedUploads(content) {
  const used = new Set();
  (function walk(v) {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === 'object') {
      if (typeof v.file === 'string' && Array.isArray(v.widths)) {
        v.widths.forEach((w) => used.add(`${v.file}-${w}.${v.ext === 'jpg' ? 'jpg' : 'webp'}`));
      }
      Object.values(v).forEach(walk);
    }
  })(content);
  return used;
}

// ---------- load / save ----------
async function api(method, body) {
  let res;
  try {
    res = await fetch('/api/admin/content', {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Network down, or the login expired and Cloudflare tried to redirect to its sign-in page.
    throw new Error('Couldn’t reach the website. Check your internet connection. If it’s fine, your login may have expired: copy any long text you’ve written, then reload this page to sign in again.');
  }
  let data = {};
  try { data = await res.json(); } catch { /* login page or network error */ }
  if (res.status === 401 || res.redirected) throw Object.assign(new Error('Your login has expired. Your changes are kept on this device: reload this page to sign in again, then press Publish.'), { auth: true });
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { conflict: data.conflict });
  return data;
}

// Put a saved draft back into the editor, including photos not yet published.
function restoreDraft(draft, sha) {
  state.content = draft.content;
  state.sha = sha;
  state.dirty = true;
  for (const [path, data] of Object.entries(draft.files || {})) pendingFiles.set(path, data);
  (function walk(v) {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === 'object') {
      if (typeof v.file === 'string' && Array.isArray(v.widths)) {
        const ext = v.ext === 'jpg' ? 'jpg' : 'webp';
        const data = pendingFiles.get(`${v.file}-${Math.max(...v.widths)}.${ext}`);
        if (data) previews.set(v.file, `data:image/${ext === 'jpg' ? 'jpeg' : 'webp'};base64,${data}`);
      }
      Object.values(v).forEach(walk);
    }
  })(state.content);
}

async function discardDraft() {
  if (!confirm('Throw away all changes that haven’t been published? The website stays as it is.')) return;
  clearTimeout(draftTimer);
  state.dirty = false;
  await draftDelete();
  location.reload();
}

function draftBanner(html, buttons) {
  const n = $('#draft-banner');
  n.innerHTML = html;
  const row = el('div', { className: 'banner-actions' });
  for (const [label, cls, fn] of buttons) {
    const b = el('button', { type: 'button', className: cls, textContent: label });
    b.onclick = fn;
    row.append(b);
  }
  n.append(row);
  n.hidden = false;
}

async function load() {
  let live;
  try {
    live = await api('GET');
  } catch (err) {
    const n = $('#status-load');
    n.className = 'notice error';
    n.textContent = err.message;
    return;
  }
  state.content = live.content;
  state.sha = live.sha;
  state.publishedJson = JSON.stringify(live.content);

  const draft = await draftGet();
  if (draft?.content && draft.baseSha === live.sha) {
    // Picking up where they left off: restore straight away.
    restoreDraft(draft, live.sha);
    buildForm();
    resetUndo();
    showDraftStatus(draft.savedAt);
    $('#save').disabled = false;
    draftBanner(`<strong>Welcome back.</strong> Your unpublished changes from ${fmtWhen(draft.savedAt)} are here. Press <strong>Publish</strong> when you’re ready.`,
      [['Throw away my changes', 'btn-small danger', discardDraft]]);
  } else if (draft?.content) {
    // The website changed since this draft began (e.g. Ricky edited it).
    buildForm();
    resetUndo();
    draftBanner(`<strong>You have unpublished changes from ${fmtWhen(draft.savedAt)}</strong>, but the website has been updated since then. Keeping your changes will replace that update when you publish.`, [
      ['Keep my changes', 'btn-small', () => {
        restoreDraft(draft, live.sha);
        const restored = state.content;
        state.content = JSON.parse(state.publishedJson);
        replaceContent(restored);
        $('#draft-banner').hidden = true;
      }],
      ['Throw them away', 'btn-small danger', async () => { await draftDelete(); $('#draft-banner').hidden = true; }],
    ]);
  } else {
    buildForm();
    resetUndo();
  }
}

// Rebuild the form from state.content, keeping open sections and scroll position.
function rebuildForm() {
  const open = [...document.querySelectorAll('#editor > details.section')].map((d) => d.open);
  const y = window.scrollY;
  buildForm(open);
  window.scrollTo(0, y);
}

function buildForm(open = []) {
  const form = $('#editor');
  form.replaceChildren(...SECTIONS.map((s, i) => el('details', { className: 'section', open: open.length ? open[i] : i === 0 },
    el('summary', {}, el('div', {}, el('h2', { textContent: s.title }), el('p', { className: 'hint', textContent: s.hint }))),
    el('div', { className: 'section-body' }, s.fields.map((f) => renderField(state.content, f))))));
  form.onsubmit = (e) => e.preventDefault();
  $('#status-load').hidden = true;
  form.hidden = false;
}

async function save() {
  if (state.saving) return;
  const missingAlt = [];
  (function walk(v) {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === 'object') {
      if (typeof v.file === 'string' && v.file.startsWith('images/uploads/') && v.alt === '') missingAlt.push(v);
      Object.values(v).forEach(walk);
    }
  })([state.content.band, state.content.who, state.content.weekend]);
  if (missingAlt.length && !confirm('One of your new photos has no description. Publish anyway?')) return;

  await writeDraft(); // make sure the latest typing is kept if publishing fails
  state.saving = true;
  $('#save').disabled = true;
  setStatus('Publishing…');
  const used = usedUploads(state.content);
  const images = [...pendingFiles].filter(([p]) => used.has(p)).map(([path, data]) => ({ path, data }));
  const sent = JSON.stringify(state.content);
  try {
    const { commit, sha } = await api('PUT', { content: state.content, sha: state.sha, images });
    state.sha = sha;
    state.saving = false;
    for (const i of images) pendingFiles.delete(i.path);
    document.querySelectorAll('.photo-actions .badge, .field > .busy').forEach((n) => { n.textContent = ''; });
    $('#draft-banner').hidden = true;
    state.publishedJson = sent;
    if (JSON.stringify(state.content) === sent) {
      state.dirty = false;
      clearTimeout(draftTimer);
      await draftDelete();
      setStatus('Published. Updating the website, usually about a minute…');
      waitUntilLive(commit);
    } else {
      // They kept typing while it published: keep that newer work as a draft.
      $('#save').disabled = false;
      await writeDraft();
    }
  } catch (err) {
    state.saving = false;
    $('#save').disabled = false;
    const msg = err.conflict
      ? 'The website was changed somewhere else while you were editing. Your changes are kept on this device: reload this page and you’ll be asked what to do.'
      : `${err.message} Your changes are still saved on this device.`;
    setStatus(msg, 'error');
  }
}

async function waitUntilLive(commit) {
  const started = Date.now();
  while (Date.now() - started < 8 * 60 * 1000) {
    await new Promise((r) => setTimeout(r, 8000));
    if (state.dirty || state.saving) return; // a newer edit has taken over the status bar
    try {
      const v = (await (await fetch(`/version.txt?t=${Date.now()}`, { cache: 'no-store' })).text()).trim();
      if (v === commit) {
        setStatus('Your changes are live. <a href="/" target="_blank" rel="noopener">View the website ↗</a>', 'done');
        return;
      }
    } catch { /* keep waiting */ }
  }
  if (!state.dirty) setStatus('Published. The website is taking longer than usual to update. Check again in a few minutes.');
}

$('#save').addEventListener('click', save);
// Drafts are kept on the device, so leaving is safe, unless a publish is mid-way,
// the last keystrokes haven't been stored yet, or this browser can't store drafts.
window.addEventListener('beforeunload', (e) => {
  if (state.saving || draftTimer || (state.dirty && !draftsWork)) { e.preventDefault(); e.returnValue = ''; }
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') writeDraft(); });
window.addEventListener('pagehide', () => writeDraft());
$('#undo').addEventListener('click', () => stepUndo(true));
$('#redo').addEventListener('click', () => stepUndo(false));
document.addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key === 's') { e.preventDefault(); writeDraft(); return; }
  // Inside a text box, Ctrl+Z is the browser's own undo for that box.
  const inField = e.target.closest?.('input, textarea, select, [contenteditable]');
  if (!mod || inField) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); stepUndo(true); }
  else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); stepUndo(false); }
});

// ---------- earlier versions ----------
async function historyApi(query = '') {
  let res;
  try {
    res = await fetch(`/api/admin/history${query}`, { credentials: 'same-origin', cache: 'no-store' });
  } catch {
    throw new Error('Couldn’t reach the website. Check your internet connection, or reload the page to sign in again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

async function loadVersions() {
  const list = $('#versions-list');
  list.textContent = 'Loading…';
  try {
    const { versions } = await historyApi();
    list.replaceChildren(...versions.map((v, i) => {
      const when = new Date(v.date).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      const who = v.by.includes('@') ? v.by.split('@')[0] : v.by;
      const row = el('li', { className: 'version' },
        el('span', {}, el('strong', { textContent: when }), el('span', { className: 'version-by', textContent: ` · ${who}` })));
      if (i === 0) {
        row.append(el('span', { className: 'version-live', textContent: 'On the website now' }));
      } else {
        const b = el('button', { type: 'button', className: 'btn-small', textContent: 'Use this version' });
        b.onclick = () => useVersion(v.sha, when, b);
        row.append(b);
      }
      return row;
    }));
    if (!versions.length) list.textContent = 'No earlier versions yet.';
  } catch (err) {
    list.textContent = err.message;
  }
}

async function useVersion(sha, when, button) {
  if (!confirm(`Load the website as it was on ${when}?\n\nThis replaces what’s in the editor now. Nothing changes on the website until you press Publish, and you can press Undo to change your mind.`)) return;
  button.disabled = true;
  button.textContent = 'Loading…';
  try {
    const { content } = await historyApi(`?sha=${sha}`);
    replaceContent(content);
    $('#versions').open = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    draftBanner(state.dirty
      ? `<strong>Loaded the version from ${when}.</strong> Check it below, then press <strong>Publish</strong> to put it back on the website.`
      : `The version from ${when} is the same as the website now, so there’s nothing to change.`,
    [['Undo this', 'btn-small', () => { stepUndo(true); $('#draft-banner').hidden = true; }]]);
  } catch (err) {
    alert(err.message);
  } finally {
    button.disabled = false;
    button.textContent = 'Use this version';
  }
}

$('#versions').addEventListener('toggle', () => { if ($('#versions').open) loadVersions(); });

load();
