import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.join(process.cwd(), 'content');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf-8'));
const maybe = (p) => (fs.existsSync(p) ? read(p) : null);
const OK = ['reviewed', 'published'];

export const LANGS = ['en', 'it', 'es'];

export function listArticles() {
  const dir = path.join(ROOT, 'articles');
  return fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'text.en.json')));
}

export function loadArticle(id) {
  const d = path.join(ROOT, 'articles', id);
  const review = maybe(path.join(d, 'review.json')) || {};
  const text = { en: read(path.join(d, 'text.en.json')) };
  for (const l of LANGS.filter((x) => x !== 'en')) {
    const tr = maybe(path.join(d, `text.${l}.json`));
    if (tr && OK.includes(review[`translation_${l}`]?.status)) text[l] = tr;
  }
  const faqs = {};
  for (const l of LANGS) {
    const f = maybe(path.join(d, `faq.${l}.json`));
    if (f && OK.includes(f.status)) faqs[l] = f.items;
  }
  const audio = maybe(path.join(d, 'audio.json'));
  const episodes = (audio?.episodes || []).filter((e) => OK.includes(e.status) && e.file);
  return {
    id,
    meta: maybe(path.join(d, 'meta.json')),
    epub: maybe(path.join(d, 'meta.epub.json')) || {},
    text,
    faqs,
    audio: { disclaimer: audio?.disclaimer || {}, episodes },
    figures: (maybe(path.join(d, 'figures.json'))?.figures) || [],
    review
  };
}

export function loadIssue(id) { return read(path.join(ROOT, 'issues', `${id}.json`)); }
export function listIssues() {
  return fs.readdirSync(path.join(ROOT, 'issues')).filter((f) => f.endsWith('.json')).map((f) => read(path.join(ROOT, 'issues', f)));
}

export function listCalls() {
  const dir = path.join(ROOT, 'calls');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8')))
    .filter((c) => c.status === 'published');
}

// Rubrica "Un disegno. Perché?": un contributo = <id>.meta.json + <id>.<lingua>.json in content/columns/un-disegno-perche
export function listDrawings() {
  const dir = path.join(ROOT, 'columns', 'un-disegno-perche');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.meta.json'))
    .map((f) => {
      const id = f.replace('.meta.json', '');
      const meta = read(path.join(dir, f));
      const text = {};
      for (const l of LANGS) { const t = maybe(path.join(dir, `${id}.${l}.json`)); if (t) text[l] = t; }
      const au = maybe(path.join(dir, `${id}.audio.json`));
      const episodes = (au?.episodes || []).filter((e) => OK.includes(e.status) && e.file);
      return { id, meta, text, audio: { disclaimer: au?.disclaimer || {}, episodes } };
    })
    .filter((d) => OK.includes(d.meta.status) && Object.keys(d.text).length > 0);
}
