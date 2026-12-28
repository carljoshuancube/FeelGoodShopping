/* One shared state for the whole shop: trolley, CHIKAFU list, currency, catalogue. */
const { useState, useEffect, useRef, useMemo, useContext, createContext, useSyncExternalStore } = React;
const html = htm.bind(React.createElement);
const KEY = LIVE ? 'smiley-live-1' : 'smiley-bag-shop-2';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

function createStore() {
  const saved = load();
  let s = { cart: {}, recipes: {}, have: {}, extra: {}, cur: 'USD', who: {}, chat: [], draft: '', lite: null, menu: 'fold', cms: {}, ...saved, ...(window.claude?.hot?.data || {}) };
  const subs = new Set();
  const persist = () => { const { cart, recipes, have, extra, cur, who, chat, draft, lite, menu, cmsLocal, me, myJob, learn, noCam, card, fav, storeId, favFrom } = s; return { cart, recipes, have, extra, cur, who, chat: chat.slice(-20), draft, lite, menu, cmsLocal, me, myJob, learn, noCam, ...(LIVE ? { favFrom, storeId, fav } : { card, fav }) }; };
  const set = f => { s = { ...s, ...(typeof f === 'function' ? f(s) : f) }; try { localStorage.setItem(KEY, JSON.stringify(persist())); } catch {} subs.forEach(x => x()); };
  window.claude?.hot?.snapshot?.(persist);
  return { get: () => s, set, sub: f => (subs.add(f), () => subs.delete(f)) };
}

/* Original content plus Backstage edits */
function applyCMS(cms) {
  const merge = (base, type) => {
    const out = base.map(b => { const o = cms[type + '--' + b.id]; return o ? (o.deleted ? null : { ...b, ...o.data }) : b; }).filter(Boolean);
    for (const k in cms) if (k.startsWith(type + '--') && !cms[k].deleted && !base.some(b => type + '--' + b.id === k)) out.push({ ...cms[k].data, id: k.slice(type.length + 2) });
    return out;
  };
  const products = merge(BASE_PRODUCTS, 'product').map(p => ({ stock: true, img: '', blurb: '', group: p.id, shape: 'box', tone: '#0E3B2E', c1: '#E9B93A', c2: '#0E3B2E', unit: 'ea', size: 1, ...p, price: +p.price || 0, was: +p.was > +p.price ? +p.was : 0, cut: String(p.img || '').startsWith('assets/pack/') }));
  return { products, byId: Object.fromEntries(products.map(p => [p.id, p])), recipes: merge(BASE_RECIPES, 'recipe').map(r => ({ ing: {}, steps: [], mins: 30, place: '', blurb: '', ...r })), people: merge(BASE_PEOPLE, 'person'), settings: { ...BASE_SETTINGS, ...(cms['settings--site']?.data || {}) } };
}

const unitTxt = (n, u) => u === 'ea' ? String(Math.ceil(n * 10) / 10) : n >= 1000 ? +(n / 1000).toFixed(2) + (u === 'g' ? ' kg' : ' L') : Math.round(n) + ' ' + u;
const unitPrice = p => p.unit === 'ea' ? p.price / p.size : p.price / p.size * 1000;
const unitName = p => p.unit === 'ea' ? 'each' : p.unit === 'g' ? 'per kg' : 'per L';

/* What the CHIKAFU list needs, with the cheapest pack (or packs) that covers it */
function listLines(s, cat) {
  const need = {};
  for (const id in s.recipes) { const r = cat.recipes.find(x => x.id === id); if (r) for (const i in r.ing) if (cat.byId[i]) { const g = cat.byId[i].group; (need[g] ||= { amt: 0, ref: i, from: [] }).amt += r.ing[i] * s.recipes[id] / 4; need[g].from.push(r.name); } }
  const lines = Object.entries(need).map(([g, n]) => {
    const amt = Math.round(n.amt * 100) / 100, opts = cat.products.filter(p => p.group === g && p.stock);
    const best = (opts.length ? opts : [cat.byId[n.ref]]).map(p => ({ p, q: Math.ceil(amt / p.size - 1e-9) })).sort((a, b) => a.q * a.p.price - b.q * b.p.price || b.p.size - a.p.size)[0];
    const got = cat.products.filter(p => p.group === g).reduce((t, p) => t + (s.cart[p.id] || 0) * p.size, 0);
    return { key: g, p: best.p, q: best.q, amt, from: n.from, got: got >= amt - 1e-6, have: !!s.have[g], missing: Math.max(0, amt - got) };
  });
  for (const id in s.extra) { const p = cat.byId[id]; if (p) lines.push({ key: 'x-' + id, x: id, p, q: s.extra[id], amt: 0, from: ['Added by you'], got: (s.cart[id] || 0) >= s.extra[id], have: !!s.have['x-' + id] }); }
  return lines.sort((a, b) => a.p.aisle - b.p.aisle || a.p.name.localeCompare(b.p.name));
}

const Ctx = createContext(null);
const store = createStore();
function useShop() { return useContext(Ctx); }
function ShopProvider({ children }) {
  const s = useSyncExternalStore(store.sub, store.get);
  const [ui, setUi] = useState({ panel: null, toast: null });
  const cms = useMemo(() => ({ ...(s.cmsLocal || {}), ...s.cms }), [s.cmsLocal, s.cms]);
  const cat = useMemo(() => liveCat(applyCMS(cms), s), [cms, s.stock, s.set]);
  const lines = useMemo(() => listLines(s, cat), [s.recipes, s.extra, s.have, s.cart, cat]);
  const tRef = useRef();
  const v = useMemo(() => {
    const rate = +cat.settings.rate || 1;
    const money = (n, c = s.cur) => c === 'USD' ? '$' + n.toFixed(2) : 'ZiG ' + (n * rate).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const rows = Object.entries(s.cart).filter(([id]) => cat.byId[id]).map(([id, q]) => ({ p: cat.byId[id], q }));
    const toast = (msg, act) => { clearTimeout(tRef.current); setUi(u => ({ ...u, toast: { msg, act } })); tRef.current = setTimeout(() => setUi(u => ({ ...u, toast: null })), 3200); };
    const setQty = (id, q) => store.set(o => { const cart = { ...o.cart }; q > 0 ? cart[id] = Math.min(99, q) : delete cart[id]; return { cart }; });
    const open = lines.filter(l => !l.got && !l.have);
    const packsFor = l => l.x ? l.q - (s.cart[l.x] || 0) : Math.ceil(l.missing / l.p.size - 1e-9);
    return {
      s, cat, lines, open, rows, money, toast, setQty, ui, cms, packsFor,
      count: rows.reduce((t, r) => t + r.q, 0), total: rows.reduce((t, r) => t + r.q * r.p.price, 0), saved: rows.reduce((t, r) => t + (r.p.was ? (r.p.was - r.p.price) * r.q : 0), 0),
      add: (id, q = 1, quiet) => { const p = cat.byId[id]; if (!p || !p.stock) return; const was = store.get().cart; setQty(id, (was[id] || 0) + q); jumpIn([p]); if (!quiet) toast((q > 1 ? q + ' x ' : '') + p.name + ' added', { t: 'Undo', f: () => store.set({ cart: was }) }); },
      addMany: (items, label) => { const was = store.get().cart, cart = { ...was }; items.forEach(({ id, qty }) => { if (cat.byId[id]?.stock) cart[id] = Math.min(99, (cart[id] || 0) + qty); }); store.set({ cart }); jumpIn(items.map(i => cat.byId[i.id])); toast(label, { t: 'Undo', f: () => store.set({ cart: was }) }); },
      addList: () => { const was = store.get().cart, cart = { ...was }; let n = 0; open.forEach(l => { if (!l.p.stock) return; const q = packsFor(l); cart[l.p.id] = Math.min(99, (cart[l.p.id] || 0) + q); n += q; }); store.set({ cart }); jumpIn(open.map(l => l.p)); toast(n + (n === 1 ? ' pack' : ' packs') + ' from your CHIKAFU list added', { t: 'Undo', f: () => store.set({ cart: was }) }); },
      setRecipe: (id, n) => store.set(o => { const recipes = { ...o.recipes }; n > 0 ? recipes[id] = Math.min(60, n) : delete recipes[id]; return { recipes }; }),
      toggleHave: k => store.set(o => ({ have: { ...o.have, [k]: !o.have[k] } })),
      setExtra: (id, q) => store.set(o => { const extra = { ...o.extra }; q > 0 ? extra[id] = q : delete extra[id]; return { extra }; }),
      openPanel: panel => setUi(u => ({ ...u, panel })), close: () => setUi(u => ({ ...u, panel: null }))
    };
  }, [s, cat, lines, ui, cms]);
  return html`<${Ctx.Provider} value=${v}>${children}<//>`;
}

/* Backstage saves: shared database when the page has one, this device otherwise */
const cloud = { db: null, assets: null, downloads: null, sample: null };
async function initCloud() {
  if (LIVE) return live.start();
  if (!window.claude?.use) return;
  const get = async n => { try { cloud[n] = await claude.use(n); } catch { cloud[n] = null; } store.set({}); };
  get('sample'); get('downloads'); get('assets'); await get('db');
  if (cloud.db) watchJobs();
  if (cloud.db) try { cloud.db.collection('cms').onSnapshot(q => { const cms = {}; q.docs.forEach(d => { cms[d.id] = d.data(); }); store.set({ cms }); }, () => {}); } catch {}
}
async function saveCMS(key, val) {
  if (LIVE) return live.saveCMS(key, val);
  if (cloud.db) { const d = cloud.db.doc('cms/' + key); val ? await d.set(val) : await d.delete(); store.set(o => { const cms = { ...o.cms }; val ? cms[key] = val : delete cms[key]; return { cms }; }); }
  else store.set(o => { const c = { ...(o.cmsLocal || {}) }; val ? c[key] = val : delete c[key]; return { cmsLocal: c }; });
}
