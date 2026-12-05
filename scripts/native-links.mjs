// Adatta la cartella dist alla versione nativa (Capacitor iOS):
// nell'app i percorsi senza nome di file (es. /it/) vengono serviti come index.html della radice,
// quindi ogni collegamento interno a una cartella deve puntare a ".../index.html".
// Da eseguire dopo `astro build`, solo nel workflow iOS (il sito web non cambia).
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../dist', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
let files = 0, changes = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.html')) fix(p);
  }
}

function fix(file) {
  let s = readFileSync(file, 'utf8');
  const before = s;
  // href="/...../"  ->  href="/...../index.html"  (anche href="/")
  s = s.replace(/(href|action)="(\/(?:[^"#?\/][^"#?]*)?\/)((?:#|\?)[^"]*)?"/g, (m, attr, path, tail) => {
    changes++;
    return `${attr}="${path}index.html${tail || ''}"`;
  });
  // reindirizzamento iniziale per lingua
  s = s.replace(/location\.replace\('\/' \+ l \+ '\/'\)/g, "location.replace('/' + l + '/index.html')");
  if (s !== before) { writeFileSync(file, s); files++; }
}

walk(root);
console.log(`native-links: ${files} file aggiornati, ${changes} collegamenti.`);
