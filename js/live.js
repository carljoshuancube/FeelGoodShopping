/* The live shop: accounts and data in Postgres, reached through this site's own address (see vercel.json).
   The database decides who may see and do what. Nothing here is trusted by it. */
const live = { jwt: null, exp: 0, busy: 0, seq: 0 };
const uuidOf = id => id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'), idOf = u => String(u).replace(/-/g, '');
const say = m => dispatchEvent(new CustomEvent('joberr', { detail: m }));

live.auth = async (path, body) => {
  const r = await fetch(AUTH_URL + path, { method: body ? 'POST' : 'GET', credentials: 'include', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok) throw new Error(j?.message || 'That did not work. Try again.'); return { j, jwt: r.headers.get('set-auth-jwt') };
};
live.token = async () => {
  if (live.jwt && live.exp - 45 > Date.now() / 1000) return live.jwt;
  if (live.asking) return live.asking;
  return live.asking = (async () => {
    let jwt = null, user = null;
    try { const { j, jwt: t } = await live.auth('get-session'); if (j?.user && t) { jwt = t; user = { id: j.user.id, name: j.user.name || '', email: j.user.email }; } } catch {}
    if (!jwt) { const { j } = await live.auth('token/anonymous'); jwt = j?.token || j?.data?.token; }
    if (!jwt) throw new Error('The shop could not be reached.');
    try { live.exp = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp || 0; } catch { live.exp = Date.now() / 1000 + 300; }
    live.jwt = jwt; if (store.get().user?.id !== user?.id) store.set({ user }); return jwt;
  })().finally(() => { live.asking = null; });
};
live.api = async (path, { method = 'GET', body, prefer } = {}, again) => {
  const t = await live.token(), r = await fetch(DATA_URL + path, { method, headers: { Authorization: 'Bearer ' + t, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(prefer ? { Prefer: prefer } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  if (r.status === 401 && !again) { live.jwt = null; return live.api(path, { method, body, prefer }, true); }
  const x = await r.text(); let j = null; try { j = x ? JSON.parse(x) : null; } catch {}
  if (!r.ok) throw new Error(j?.message && !/permission denied|violates|syntax/i.test(j.message) ? j.message : 'That was not allowed, or something went wrong. Try again.'); return j;
};
live.rpc = (name, args = {}) => live.api('rpc/' + name, { method: 'POST', body: args });
live.upsert = (table, key, row) => live.api(table + '?on_conflict=' + key, { method: 'POST', body: row, prefer: 'resolution=merge-duplicates,return=minimal' });

/* what everyone may see */
live.shop = async () => {
  const [st, cm, se, su] = await Promise.all([live.api('store_products?select=store_id,product_id,price_cents,was_cents,qty,in_stock'), live.api('cms?select=key,data,deleted'), live.api('settings?select=key,value'), live.api('supermarkets?select=id,label,area_id&active=eq.true&order=id')]);
  const sid = store.get().storeId && su.some(x => x.id === store.get().storeId) ? store.get().storeId : su[0]?.id;
  store.set({ stores: su, storeId: sid, stock: Object.fromEntries(st.filter(x => x.store_id === sid).map(x => [x.product_id, x])), cms: Object.fromEntries(cm.map(x => [x.key, { data: x.data, deleted: x.deleted }])), set: Object.fromEntries(se.map(x => [x.key, x.value])) });
};
/* price, stock and fees come from the database, on top of the pictures and words that ship with the page */
const liveCat = (cat, s) => {
  if (!LIVE || !s.stock) return cat; const S = s.set || {};
  const products = cat.products.map(p => { const x = s.stock[p.id]; return x ? { ...p, price: x.price_cents / 100, was: x.was_cents > x.price_cents ? x.was_cents / 100 : 0, qty: x.qty, stock: x.in_stock && x.qty > 0 } : { ...p, stock: false }; });
  return { ...cat, products, byId: Object.fromEntries(products.map(p => [p.id, p])), people: [], settings: { ...cat.settings, delivery: (+S.rider_fee_cents || 0) / 100, pointsPer: +S.points_per_dollar || 0, pointsWorth: +S.points_per_swap_dollar ? 1 / +S.points_per_swap_dollar : 0, rate: +S.zig_rate || cat.settings.rate, rateDate: S.zig_rate_date || cat.settings.rateDate } };
};
/* what belongs to the person signed in */
live.me = async () => {
  const u = store.get().user; if (!u) { store.set({ card: null, fav: {}, staff: [], admin: false, jobs: {}, myJob: null }); return; }
  const [c, log, fav, staff, wait, codes] = await Promise.all([live.api('cards?select=no,balance_cents,points'), live.api('card_log?select=kind,amount_cents,points,note,at&order=at.desc&limit=60'), live.api('favourites?select=kind,ref'), live.api('staff?select=role,display_name,area_id,about,on_duty,approved,fee_cents,store_id&user_id=eq.' + encodeURIComponent(u.id)), live.api('payments?select=id,amount_cents,method&kind=eq.topup&status=eq.pending&user_id=eq.' + encodeURIComponent(u.id)), live.api('barcodes?select=code,product_id')]);
  const admin = staff.some(x => x.role === 'admin' && x.approved), was = store.get().fav || {}, now = Object.fromEntries(fav.map(f => [(f.kind === 'recipe' ? 'r-' : 'p-') + f.ref, 1])), extra = store.get().favFrom ? [] : Object.keys(was).filter(k => !now[k]);
  store.set({ card: { no: (c[0]?.no || '').replace(/(.{4})(?=.)/g, '$1 '), bal: c[0]?.balance_cents || 0, pts: c[0]?.points || 0, log: log.map(l => ({ t: l.kind, amt: l.amount_cents, pts: l.points, note: l.note, at: l.at })), wait }, fav: { ...now, ...Object.fromEntries(extra.map(k => [k, 1])) }, favFrom: u.id, staff, admin, codes: Object.fromEntries(codes.map(x => [x.code, x.product_id])) });
  extra.forEach(k => live.fav(k, true)); if (!admin) try { store.set({ noAdmin: !(await live.rpc('admin_exists')) }); } catch {}
};
live.fav = (k, on) => { const kind = k[0] === 'r' ? 'recipe' : 'product', ref = k.slice(2); return (on ? live.upsert('favourites', 'user_id,kind,ref', { user_id: store.get().user.id, kind, ref }) : live.api(`favourites?kind=eq.${kind}&ref=eq.${encodeURIComponent(ref)}`, { method: 'DELETE' })).catch(e => say(e.message)); };

/* jobs, in the shape the screens use */
live.jobs = async () => {
  const u = store.get().user; if (!u || live.busy) return; const seq = live.seq, os = await live.api('orders?select=*&order=created_at.desc&limit=30'), mine = os.filter(o => [o.customer_id, o.shopper_id, o.rider_id].includes(u.id)), q = 'order_id=in.(' + mine.map(o => o.id).join(',') + ')';
  const [its, cons, pins] = mine.length ? await Promise.all([live.api('order_items?select=*&' + q), live.api('order_contacts?select=*&' + q), live.api('order_pins?select=*&' + q)]) : [[], [], []];
  if (live.busy || seq !== live.seq) return; const jobs = {};
  mine.forEach(o => { const c = cons.find(x => x.order_id === o.id), items = {}; its.filter(i => i.order_id === o.id).forEach(i => { items['i' + String(i.line).padStart(3, '0')] = { id: i.product_id, name: i.name, price: i.price_cents / 100, q: i.qty, got: i.got, st: i.status, by: i.checked_by, swap: i.swap_product_id, sprice: (i.swap_price_cents || 0) / 100, was: i.swapped }; });
    jobs[idOf(o.id)] = { no: o.no, t: +new Date(o.created_at), status: o.status, customer: o.customer_id, shopper: o.shopper_id, sname: o.shopper_name, rider: o.rider_id, rname: o.rider_name, fee: o.shopper_fee_cents / 100, del: o.rider_fee_cents / 100, est: o.est_cents / 100, note: o.note, bags: o.bags, who: { name: c?.name || o.first_name, phone: c?.phone || '', addr: c?.address || '', area: o.area_id }, pin: pins.find(x => x.order_id === o.id)?.pin, items, ans: {}, pay: o.pay_ask ? { till: o.till_cents / 100, n: o.pay_ask, no: o.pay_no, ref: o.pay_ref, how: o.pay_method === 'card' ? SHOPCARD : o.pay_method, pts: o.points, total: (o.till_cents + o.shopper_fee_cents + o.rider_fee_cents) / 100 } : null }; });
  const act = Object.entries(jobs).find(([, j]) => j.customer === u.id && !['delivered', 'cancelled'].includes(j.status)); store.set({ jobs, myJob: act ? act[0] : null });
};
/* turns what a screen wants into the one database action that allows it */
live.patch = async (id, p) => {
  const o = uuidOf(id), j = store.get().jobs[id], [k, it] = Object.entries(p.items || {})[0] || [], [ak, av] = Object.entries(p.ans || {})[0] || [], line = +String(k || ak || '').slice(1);
  const call = it?.st === 'done' ? ['check_item', { p_line: line, p_got: it.got, p_code: it.code || null }] : it?.st === 'ask' ? ['offer_swap', { p_line: line, p_product: it.swap }] : it?.st === 'out' ? ['offer_swap', { p_line: line, p_product: null }] : ak && av ? ['answer_swap', { p_line: line, p_yes: av === 'yes' }]
    : p.status === 'picking' ? ['accept_order', {}] : p.status === 'till' ? ['ask_payment', { p_till_cents: cents(p.pay.till) }] : p.status === 'paid' ? ['pay_with_card', { p_expected_cents: cents(j.pay.till + feesOf(j)) }] : p.status === 'courier' ? ['dispatch', { p_rider: p.rider, p_bags: p.bags }] : p.status === 'cancelled' ? ['cancel_order', {}] : p.pay?.no ? ['decline_payment', {}] : null;
  if (!call) return false; live.busy++; live.seq++; if (p.status !== 'paid') store.set(s => ({ jobs: { ...s.jobs, [id]: mergeDeep(s.jobs[id], p) } })); let ok = true;
  try { await live.rpc(call[0], { p_order: o, ...call[1] }); } catch (e) { ok = false; say(e.message); } live.busy--; live.seq++;
  try { await live.jobs(); if (p.status === 'paid') await live.me(); } catch {} return ok;
};
live.create = async job => { const u = await live.rpc('place_order', { p_store: store.get().storeId, p_shopper: job.shopper, p_items: Object.values(job.items).map(i => ({ id: i.id, q: i.q })), p_name: job.who.name, p_phone: job.who.phone, p_address: job.who.addr, p_area: job.who.area, p_note: job.note }); live.seq++; await live.jobs(); return idOf(u); };
const TONES = ['#E8674B', '#1F66A6', '#4A2A86', '#12663B', '#B3121D', '#17324F'];
live.near = async (area, role) => { if (!area || !store.get().user) return; const key = role + area; try { const r = await live.rpc('nearby', { p_area: area, p_role: role }); store.set(s => ({ near: { ...(s.near || {}), [key]: r.map(p => ({ id: p.user_id, role, name: p.display_name, about: p.about, fee: p.fee_cents / 100, area: p.area_id, km: +p.km, at: { name: p.area }, tone: TONES[[...p.user_id].reduce((t, c) => t + c.charCodeAt(0), 0) % 6] })) } })); } catch (e) { say(e.message); } };

live.saveCMS = async (key, val) => {
  const [type, id] = key.split('--'), d = val?.data || {};
  if (val) await live.upsert('cms', 'key', { key, type, data: d, deleted: !!val.deleted, updated_at: new Date().toISOString() }); else await live.api('cms?key=eq.' + encodeURIComponent(key), { method: 'DELETE' });
  if (type === 'product') { const p = val?.deleted ? null : { ...(BASE_PRODUCTS.find(x => x.id === id) || {}), ...d };
    if (!p) await live.api(`store_products?product_id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: { in_stock: false } });
    else if (p.name) { await live.upsert('products', 'id', { id, name: p.name, aisle: +p.aisle, size: +p.size, unit: p.unit, pack_group: p.group || id, blurb: p.blurb || '', img: String(p.img || '').startsWith('data:') ? '' : p.img || '' }); await live.upsert('store_products', 'store_id,product_id', { store_id: store.get().storeId, product_id: id, price_cents: cents(p.price), was_cents: cents(+p.was || 0), qty: Math.round(+p.qty || 0), in_stock: p.stock !== false }); const c = normCode(p.barcode || ''); if (/^\d{8,14}$/.test(c)) await live.upsert('barcodes', 'code', { code: c, product_id: id, source: 'admin' }); } }
  if (key === 'settings--site' && val) for (const [k, v] of [['rider_fee_cents', cents(+d.delivery || 0)], ['points_per_dollar', +d.pointsPer || 0], ['points_per_swap_dollar', +d.pointsWorth > 0 ? Math.round(1 / +d.pointsWorth) : 0], ['zig_rate', +d.rate], ['zig_rate_date', d.rateDate || '']]) await live.upsert('settings', 'key', { key: k, value: v });
  await live.shop();
};

live.start = async () => {
  try { await live.token(); await live.shop(); } catch (e) { store.set({ offline: true }); say('The shop could not reach its stock list. Prices may be out of date.'); return; }
  store.set({ offline: false }); try { await live.me(); await live.jobs(); } catch (e) { say(e.message); }
  if (live.timer) return; let n = 0; live.timer = setInterval(async () => { if (document.hidden || !store.get().user) return; const hot = /^#(job|pick|ride)/.test(location.hash) || store.get().myJob; if (++n % (hot ? 1 : 10)) return; try { await live.jobs(); if (n % 8 === 0) await live.me(); } catch {} }, 4000);
};
live.fresh = async () => { live.jwt = null; await live.token(); await live.me(); await live.jobs(); };

function AccountPanel() {
  const { s, close, toast } = useShop(), back = /[?&]token=/.test(location.search) && new URLSearchParams(location.search).get('token'), [mode, setMode] = useState(back ? 'reset' : 'in'), [f, setF] = useState({}), [err, setErr] = useState(''), [ok, setOk] = useState(''), [busy, setBusy] = useState(false), I = (k, t, type, ac) => html`<label>${t}<input id=${'ac-' + k} type=${type} autoComplete=${ac} value=${f[k] || ''} onChange=${e => { setF({ ...f, [k]: e.target.value }); setErr(''); }} /></label>`;
  const send = async e => {
    e.preventDefault(); if (busy) return; const email = (f.email || '').trim(); setErr(''); setOk('');
    if (mode !== 'reset' && !/^\S+@\S+\.\S+$/.test(email)) return setErr('Check the email address.'); if (mode === 'up' && !f.name?.trim()) return setErr('What should we call you?'); if (mode !== 'forgot' && (f.pass || '').length < 8) return setErr('The password needs at least 8 characters.');
    setBusy(true);
    try {
      if (mode === 'forgot') { await live.auth('request-password-reset', { email, redirectTo: location.origin + '/?reset=1' }); setOk('If that email has an account, a reset link is on its way.'); }
      else if (mode === 'reset') { await live.auth('reset-password', { newPassword: f.pass, token: back }); history.replaceState(null, '', location.pathname + location.hash); setMode('in'); setOk('Password changed. Sign in with it now.'); }
      else { await live.auth(mode === 'up' ? 'sign-up/email' : 'sign-in/email', { email, password: f.pass, ...(mode === 'up' ? { name: f.name.trim() } : {}) }); await live.fresh(); if (!store.get().user) throw new Error('Signed in, but this browser blocked the cookie. Allow cookies for this site and try again.'); close(); toast('Hello, ' + first(store.get().user.name || email)); }
    } catch (x) { setErr(x.message); } setBusy(false);
  };
  if (s.user && mode !== 'reset') { const js = Object.entries(s.jobs || {}).filter(([, j]) => j.customer === s.user.id); return html`<${Drawer} title="My account" onClose=${close} foot=${html`<button className="btn o w" onClick=${async () => { try { await live.auth('sign-out', {}); } catch {} live.jwt = null; store.set({ user: null, favFrom: null, me: {}, near: {} }); try { await live.fresh(); } catch {} close(); go('home'); }}>Sign out</button>`}><div className="form"><p><b>${s.user.name}</b><br /><span className="mut">${s.user.email}</span></p><a className="btn" href="#card">My card and favourites</a>${s.staff?.some(x => x.role !== 'admin') && html`<a className="btn o" href="#pick">Shopper and rider jobs</a>`}${s.admin && html`<a className="btn o" href="#admin">Backstage</a>`}</div>${js.length > 0 && html`<div className="sec">My jobs</div>${js.map(([id, j]) => html`<a className="ajob" key=${id} href=${'#job-' + id}><span><b>Job ${j.no}</b><span className="mut sm">${new Date(j.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${Object.keys(j.items).length} products</span></span><em>${j.status === 'cancelled' ? 'Cancelled' : STAGES[stageOf(j)][1]}</em></a>`)}`}<//>`; }
  return html`<${Drawer} title=${{ in: 'Sign in', up: 'Create an account', forgot: 'Reset your password', reset: 'Choose a new password' }[mode]} onClose=${close}><form className="form" onSubmit=${send} noValidate>${mode === 'up' && I('name', 'Name', 'text', 'name')}${mode !== 'reset' && I('email', 'Email', 'email', 'email')}${mode !== 'forgot' && I('pass', 'Password', 'password', mode === 'in' ? 'current-password' : 'new-password')}${err && html`<p role="alert" style=${{ color: '#B42318', fontWeight: 600 }}>${err}</p>`}${ok && html`<p role="status" style=${{ color: 'var(--save)', fontWeight: 600 }}>${ok}</p>`}<button className="btn y" disabled=${busy}>${busy ? 'One moment' : { in: 'Sign in', up: 'Create account', forgot: 'Send me a link', reset: 'Save password' }[mode]}</button>${mode !== 'reset' && html`<button type="button" className="btn o" onClick=${() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(''); }}>${mode === 'in' ? 'I am new here' : 'I have an account'}</button>`}${mode === 'in' && html`<button type="button" className="lnk" onClick=${() => { setMode('forgot'); setErr(''); }}>I forgot my password</button>`}</form><//>`;
}
const SignIn = ({ why }) => { const { openPanel } = useShop(); return html`<div className="empty"><${Bag} /><h2>Sign in first</h2><p className="mut">${why}</p><button className="btn y" onClick=${() => openPanel('account')}>Sign in or join</button></div>`; };

/* shopper and rider sign-up, and duty */
function Work() {
  const { s, toast } = useShop(), st = (s.staff || []).filter(x => ['shopper', 'rider'].includes(x.role)), [f, setF] = useState({ role: 'shopper', name: s.user?.name || '', area: '', about: '' }), [err, setErr] = useState(''), [open, setOpen] = useState(false), S = (k, e) => setF({ ...f, [k]: e.target.value });
  const apply = async e => { e.preventDefault(); if (!f.name.trim() || !f.area) return setErr('Give your name and area.'); try { await live.rpc('apply_staff', { p_role: f.role, p_name: f.name.trim(), p_area: f.area, p_about: f.about.trim() }); await live.me(); setOpen(false); toast('Sent. The shop will approve you.'); } catch (x) { setErr(x.message); } };
  return html`<div className="work">${st.map(x => html`<div className="duty" key=${x.role}><span><b>${x.role === 'rider' ? 'Rider' : 'Shopper'}</b><span className="sm">${x.approved ? (x.on_duty ? 'On duty. Jobs can come to you.' : 'Off duty') : 'Waiting for the shop to approve you'}</span></span>${x.approved && html`<button className=${'btn ' + (x.on_duty ? 'dk' : 'y')} onClick=${async () => { try { await live.rpc('set_duty', { p_role: x.role, p_on: !x.on_duty }); await live.me(); } catch (e) { say(e.message); } }}>${x.on_duty ? 'Go off duty' : 'Go on duty'}</button>`}</div>`)}
    ${(!st.length || open) ? html`<form className="form" onSubmit=${apply}><h2>Work with us</h2><div className="opt">${['shopper', 'rider'].map(r => html`<button type="button" key=${r} aria-pressed=${f.role === r} onClick=${() => setF({ ...f, role: r })}>${r === 'rider' ? 'Rider' : 'Shopper'}</button>`)}</div><label>Name customers see<input id="wk-name" value=${f.name} onChange=${e => S('name', e)} /></label><label>Your area<select id="wk-area" value=${f.area} onChange=${e => S('area', e)}><option value="">Choose</option>${AREAS.map(a => html`<option key=${a.id} value=${a.id}>${a.city}, ${a.name}</option>`)}</select></label><label>One line about you<input id="wk-about" maxLength="120" value=${f.about} onChange=${e => S('about', e)} placeholder=${f.role === 'rider' ? 'Motorbike with a delivery box' : 'Careful with eggs and bread'} /></label>${err && html`<p role="alert">${err}</p>`}<button className="btn y">Apply</button></form>` : st.length < 2 && html`<button className="lnk" onClick=${() => { setF({ ...f, role: st[0].role === 'rider' ? 'shopper' : 'rider' }); setOpen(true); }}>Also work as a ${st[0].role === 'rider' ? 'shopper' : 'rider'}</button>`}</div>`;
}
/* Backstage pages that only exist in the live shop */
function StaffAdmin() {
  const [l, setL] = useState(null), { money, toast } = useShop(), load = () => live.rpc('admin_people').then(setL).catch(e => say(e.message)); useEffect(() => { load(); }, []);
  const upd = async (x, d) => { try { await live.api(`staff?user_id=eq.${encodeURIComponent(x.user_id)}&role=eq.${x.role}`, { method: 'PATCH', body: d }); toast('Saved'); load(); } catch (e) { say(e.message); } };
  return html`<div className="ladm">${!l ? html`<p>Loading</p>` : !l.filter(x => x.role !== 'admin').length ? html`<p className="mut">Nobody has applied yet. Shoppers and riders apply from Shopper sign-in, and you approve them here.</p>` : l.filter(x => x.role !== 'admin').map(x => html`<div className="lrow" key=${x.user_id + x.role}><span><b>${x.display_name}</b><span className="mut sm">${x.role === 'rider' ? 'Rider' : 'Shopper'}, ${AREAS.find(a => a.id === x.area_id)?.name || 'no area'}, ${x.email}${x.about ? '. ' + x.about : ''}</span></span>${x.role === 'shopper' && html`<label className="sm">Fee, USD<input type="number" min="0" max="50" step="0.5" defaultValue=${x.fee_cents / 100} onBlur=${e => { const c = cents(+e.target.value); if (c !== x.fee_cents && c >= 0 && c <= 5000) upd(x, { fee_cents: c }); }} /></label>`}<button className=${'btn s ' + (x.approved ? 'o' : 'y')} onClick=${() => upd(x, x.approved ? { approved: false, on_duty: false } : { approved: true })}>${x.approved ? 'Suspend' : 'Approve'}</button></div>`)}</div>`;
}
function LoadsAdmin() {
  const [l, setL] = useState(null), [ref, setRef] = useState({}), { money, toast } = useShop(), load = () => live.rpc('admin_topups').then(setL).catch(e => say(e.message)); useEffect(() => { load(); }, []);
  const act = async (f, a, m) => { try { await live.rpc(f, a); toast(m); load(); live.me(); } catch (e) { say(e.message); } };
  return html`<div className="ladm"><p className="mut">Confirm a load only after the money has arrived. Type the reference from EcoCash, InnBucks or the bank.</p>${!l ? html`<p>Loading</p>` : !l.length ? html`<p>No loads are waiting.</p>` : l.map(x => html`<div className="lrow" key=${x.id}><span><b className="num">${money(x.amount_cents / 100)} by ${x.method}</b><span className="mut sm">${x.name}, ${x.email}</span></span><label className="sm">Reference<input value=${ref[x.id] || ''} onChange=${e => setRef({ ...ref, [x.id]: e.target.value })} /></label><button className="btn s y" disabled=${!(ref[x.id] || '').trim()} onClick=${() => act('confirm_topup', { p_payment: x.id, p_ref: ref[x.id].trim() }, 'Money added to the card')}>Confirm</button><button className="btn s o" onClick=${() => act('reject_topup', { p_payment: x.id }, 'Load turned down')}>Turn down</button></div>`)}</div>`;
}
function AdminGate() {
  const { s, openPanel, toast } = useShop();
  return html`<div className="gate"><${Bag} />${!s.user ? html`<p>Backstage is for the shop's owner.</p><button className="btn y" onClick=${() => { go('home'); setTimeout(() => openPanel('account'), 60); }}>Sign in</button>` : s.noAdmin ? html`<p>This shop has no owner yet. The first person to claim it runs Backstage.</p><button className="btn y" onClick=${async () => { try { const ok = await live.rpc('claim_admin'); await live.me(); toast(ok ? 'You are the owner' : 'Someone already claimed it'); } catch (e) { say(e.message); } }}>I am the owner</button>` : html`<p>${s.user.email} does not have access to Backstage.</p>`}</div>`;
}
const askNear = (a, r) => live.near(a, r); // Send has its own 'live'
