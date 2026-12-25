/**
 * वंशावळ: Google Sheet मध्ये माहिती जतन करणारा कोड.
 * Sheet → Extensions → Apps Script मध्ये हा पूर्ण मजकूर टाका.
 * Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 *
 * आधीपासून चालू असेल तर: जुना मजकूर काढून हा टाका, Save करा, मग
 * Deploy → Manage deployments → Edit (पेन्सिल) → Version: New version → Deploy. पत्ता तोच राहतो.
 */
const HEAD = {
  families: ['code', 'नाव', 'rev', 'data'],
  people: ['code', 'id', 'नाव', 'आडनाव', 'मूळ गाव', 'सध्या', 'data'],
  log: ['code', 'id', 'वेळ', 'कोणी', 'काय', 'data'],
  photos: ['code', 'photo', 'data'],
};
const MAX = { families: 500, people: 3000, ops: 3100, body: 3000000, photos: 1500 };

function doGet() { return out({ ok: true, app: 'vanshaval', v: 2 }); }

function doPost(e) {
  try {
    const body = e.postData.contents;
    if (body.length > MAX.body) return out({ err: 'big' });
    const q = JSON.parse(body);
    if (q.a === 'create') { if (!CODE.test(q.c || '')) return out({ err: 'none' }); }
    else {
      const who = auth(String(q.c || ''));
      if (who.err) return out({ err: who.err });
      q.c = who.code;
      if (q.a === 'get') return out(read(q.c, q.rev, who.edit));
      if (q.a === 'photos') return out(readPhotos(q.c, q.v));
      if (!who.edit) return out({ err: 'view' });
      if (q.a === 'log') return out(readLog(q.c));
      if (q.a !== 'write' && q.a !== 'name') return out({ err: 'bad' });
    }
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return out({ err: 'busy' });
    try { return out(q.a === 'create' ? create(q) : q.a === 'name' ? rename(q) : write(q)); }
    finally { SpreadsheetApp.flush(); lock.releaseLock(); }
  } catch (x) {
    console.error(x);
    return out({ err: 'bad' });
  }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function tab(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.getRange(1, 1, 1, HEAD[name].length).setValues([HEAD[name]]); s.setFrozenRows(1); }
  return s;
}
function rows(s) { const n = s.getLastRow() - 1; return n > 0 ? s.getRange(2, 1, n, s.getLastColumn()).getValues() : []; }
/* = + - @ ने सुरू होणारा मजकूर Sheet मध्ये सूत्र म्हणून चालू नये */
function safe(v) { v = String(v == null ? '' : v); return /^[=+\-@']/.test(v) ? "'" + v : v; }
function str(v, n) { return String(v == null ? '' : v).slice(0, n); }

/* पत्ता तीन प्रकारचा असतो:
   22 अक्षरांचा मूळ कोड        -> बदलता येते
   Jadhav-xxxxxxxxxx (10)     -> बदलता येते
   Jadhav-xxxxxx (6)          -> फक्त पाहता येते
   Jadhav                     -> परिवाराने परवानगी दिली असेल तरच, आणि फक्त पाहता येते */
const CODE = /^[a-z2-9]{22}$/, SLUG = /^[A-Za-z0-9]{3,20}$/;
function auth(c) {
  if (CODE.test(c)) return { code: c, edit: true };
  const m = c.match(/^([A-Za-z0-9]{3,20})(?:-([a-z2-9]{6}|[a-z2-9]{10}))?$/);
  if (!m) return { err: 'none' };
  const cache = CacheService.getScriptCache(), k = 'a' + c.toLowerCase(), hit = cache.get(k);
  if (hit) return JSON.parse(hit);
  const row = rows(tab('families')).find(r => (JSON.parse(r[3]).slug || '').toLowerCase() === m[1].toLowerCase());
  if (!row) return { err: 'none' };
  const meta = JSON.parse(row[3]);
  if (!m[2] ? !meta.open : m[2] !== meta.ek && m[2] !== meta.vk) return { err: 'key' };
  const who = { code: row[0], edit: !!m[2] && m[2] === meta.ek };
  cache.put(k, JSON.stringify(who), 300);
  return who;
}
function key(n) {
  let k = '';
  while (k.length < n) k += Utilities.getUuid().replace(/-/g, '').slice(0, 12).match(/../g).map(h => 'abcdefghijkmnpqrstuvwxyz23456789'[parseInt(h, 16) & 31]).join('');
  return k.slice(0, n);
}
/* लिंकचे नाव ठरवणे */
function rename(q) {
  const f = family(q.c), slug = String(q.slug || '');
  if (!f.row) return { err: 'none' };
  if (!SLUG.test(slug) || slug.toLowerCase() === 'demo') return { err: 'slug' };
  if (rows(f.s).some(r => r[0] !== q.c && (JSON.parse(r[3]).slug || '').toLowerCase() === slug.toLowerCase())) return { err: 'taken' };
  const meta = Object.assign({}, f.meta, { slug: slug, open: !!q.open, vk: f.meta.vk || key(6), ek: f.meta.ek || key(10) });
  if (!meta.open || (f.meta.slug || '') !== slug) CacheService.getScriptCache().removeAll([f.meta.slug || slug, slug].map(x => 'a' + x.toLowerCase()));
  return { rev: bump(f, q.c, meta), meta: pub(meta, true) };
}
function pub(m, edit) {
  const o = { name: m.name, at: m.at };
  if (m.slug) { o.slug = m.slug; o.open = !!m.open; o.vk = m.vk; if (edit) o.ek = m.ek; }
  return o;
}

function family(c) {
  const s = tab('families'), all = rows(s), i = all.findIndex(r => r[0] === c);
  return i < 0 ? { s: s, n: all.length } : { s: s, row: i + 2, rev: Number(all[i][2]), meta: JSON.parse(all[i][3]) };
}
function person(d) {
  const o = {}, len = { n: 80, sn: 80, alt: 80, mh: 80, vil: 80, now: 80, note: 400, f: 40, m: 40, s: 40, ph: 40, na: 40 };
  for (const k in len) if (d[k] != null) o[k] = str(d[k], len[k]);
  for (const k of ['o', 'at']) if (d[k] != null) o[k] = Number(d[k]) || 0;
  for (const k of ['late', 'u', 'del']) if (d[k] != null) o[k] = !!d[k];
  o.g = d.g === 'm' ? 'm' : 'f';
  if (!o.n) throw new Error('name');
  return o;
}
function personRow(c, id, d) { return [c, id, d.del ? '(काढलेले) ' + d.n : d.n, d.sn, d.vil, d.now].map(safe).concat(JSON.stringify(d)); }
function bump(f, c, meta) {
  const rev = f.rev + 1;
  f.s.getRange(f.row, 2, 1, 3).setValues([[safe(meta.name), rev, JSON.stringify(meta)]]);
  CacheService.getScriptCache().put('r' + c, String(rev), 21600);
  return rev;
}

function read(c, rev, edit) {
  const cache = CacheService.getScriptCache();
  if (rev && cache.get('r' + c) === String(rev)) return { rev: rev, same: true };
  const f = family(c);
  if (!f.row) return { err: 'none' };
  const people = {};
  if (rev !== f.rev) rows(tab('people')).forEach(r => { if (r[0] === c) people[r[1]] = JSON.parse(r[6]); });
  if (!cache.get('r' + c)) cache.put('r' + c, String(f.rev), 600);
  return rev === f.rev ? { rev: rev, same: true } : { rev: f.rev, edit: edit, meta: pub(f.meta, edit), people: people };
}
function readLog(c) {
  if (!family(c).row) return { err: 'none' };
  const log = {};
  rows(tab('log')).filter(r => r[0] === c).slice(-100).forEach(r => { log[r[1]] = JSON.parse(r[5]); });
  return { log: log };
}
function readPhotos(c, v) {
  const s = tab('photos'), n = s.getLastRow() - 1, want = (Array.isArray(v) ? v : []).slice(0, 40), photos = {};
  if (n > 0) s.getRange(2, 1, n, 2).getValues().forEach((r, i) => { if (r[0] === c && want.indexOf(r[1]) >= 0) photos[r[1]] = s.getRange(i + 2, 3, 1, 1).getValues()[0][0]; });
  return { photos: photos };
}
function create(q) {
  const f = family(q.c), ids = Object.keys(q.people || {});
  if (f.row) return { rev: f.rev };
  if (f.n >= MAX.families || !ids.length || ids.length > MAX.people) return { err: 'big' };
  const list = ids.filter(i => /^\w{1,40}$/.test(i)).map(i => personRow(q.c, i, person(q.people[i])));
  const meta = { name: str(q.meta.name, 80) || 'परिवार', at: Date.now() }, s = tab('people');
  s.getRange(s.getLastRow() + 1, 1, list.length, 7).setValues(list);
  f.s.getRange(f.s.getLastRow() + 1, 1, 1, 4).setValues([[q.c, safe(meta.name), 1, JSON.stringify(meta)]]);
  return { rev: 1 };
}
function write(q) {
  const f = family(q.c), ops = q.ops || [];
  if (!f.row) return { err: 'none' };
  if (!ops.length || ops.length > MAX.ops) return { err: 'big' };
  const s = tab('people'), at = {}, all = rows(s), add = [], change = {}, logs = [], pics = [];
  let meta = f.meta, count = 0;
  all.forEach((r, i) => { if (r[0] === q.c) { at[r[1]] = i; count++; } });
  /* आधी सगळे तपासा, मग एकदम लिहा */
  ops.forEach(o => {
    const k = String(o.path).split('/');
    if (o.path === 'meta') { meta = Object.assign({}, meta, { name: str(o.data.name, 80) || meta.name }); return; }
    if (!/^\w{1,40}$/.test(k[1] || '') || k.length !== 2) throw new Error('path');
    if (k[0] === 'photos') {
      if (!/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]{100,48000}$/.test(o.data)) throw new Error('photo');
      pics.push([q.c, k[1], o.data]); return;
    }
    if (k[0] === 'log') {
      const d = o.data, l = { at: Date.now(), w: str(d.w, 170), t: str(d.t, 300), b: (d.b || []).slice(0, MAX.people).map(x => ({ id: str(x.id, 40), d: x.d ? person(x.d) : null })) };
      const j = JSON.stringify(l); if (j.length > 49000) l.b = [];
      logs.push([q.c, k[1], new Date(), safe(l.w), safe(l.t), JSON.stringify(l)]); return;
    }
    if (k[0] !== 'people') throw new Error('path');
    const i = at[k[1]], old = change[k[1]] || (i === undefined ? null : JSON.parse(all[i][6]));
    if (o.op === 'update' && !old) throw new Error('missing');
    change[k[1]] = person(o.op === 'update' ? Object.assign({}, old, o.data) : o.data);
  });
  if (count + Object.keys(change).filter(i => at[i] === undefined).length > MAX.people) return { err: 'big' };
  if (pics.length) {
    const t = tab('photos'), n = t.getLastRow();
    if (n > 1 && t.getRange(2, 1, n - 1, 1).getValues().filter(r => r[0] === q.c).length + pics.length > MAX.photos) return { err: 'big' };
    t.getRange(n + 1, 1, pics.length, 3).setValues(pics);
  }
  Object.keys(change).forEach(id => {
    const r = personRow(q.c, id, change[id]);
    if (at[id] === undefined) add.push(r); else s.getRange(at[id] + 2, 1, 1, 7).setValues([r]);
  });
  if (add.length) s.getRange(s.getLastRow() + 1, 1, add.length, 7).setValues(add);
  if (logs.length) { const l = tab('log'); l.getRange(l.getLastRow() + 1, 1, logs.length, 6).setValues(logs); }
  return { rev: bump(f, q.c, meta) };
}
