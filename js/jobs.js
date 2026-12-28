/* Personal shopper jobs: one shared record per job, seen by the customer, the shopper and the rider.
   Lives in the shared database when the page has one, on this device otherwise. Payments are simulated. */
const LJ = 'smiley-jobs-1';
const readLJ = () => { try { return JSON.parse(localStorage.getItem(LJ)) || {}; } catch { return {}; } };
store.set({ jobsLocal: readLJ() });
addEventListener('storage', e => { if (e.key === LJ) store.set({ jobsLocal: readLJ() }); });
const setLJ = jobsLocal => { try { localStorage.setItem(LJ, JSON.stringify(jobsLocal)); } catch {} store.set({ jobsLocal }); };
const mergeDeep = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? mergeDeep(o[k] || {}, b[k]) : b[k]; return o; };
const allJobs = s => LIVE ? s.jobs || {} : ({ ...(s.jobsLocal || {}), ...(s.jobs || {}) });
let jobQ = Promise.resolve();
const patchJob = (id, patch) => {
  if (LIVE) return live.patch(id, patch);
  if (store.get().jobs?.[id]) { jobQ = jobQ.then(() => cloud.db.doc('jobs/' + id).update(patch)).catch(e => dispatchEvent(new CustomEvent('joberr', { detail: e?.message }))); return jobQ; }
  const l = store.get().jobsLocal || {}; if (l[id]) setLJ({ ...l, [id]: mergeDeep(l[id], patch) }); return Promise.resolve();
};
async function createJob(job) {
  if (LIVE) return live.create(job);
  const { id, ...d } = job;
  if (cloud.db) try { await cloud.db.doc('jobs/' + id).set(d); store.set(o => ({ jobs: { ...(o.jobs || {}), [id]: d }, myJob: id })); return true; } catch {}
  setLJ({ ...(store.get().jobsLocal || {}), [id]: d }); store.set({ myJob: id }); return false;
}
async function dropJob(id) {
  if (LIVE) { store.set({ auto: null }); if (['booked', 'picking'].includes(allJobs(store.get())[id]?.status)) await live.patch(id, { status: 'cancelled' }); return; } store.set({ myJob: null, auto: null }); if (store.get().jobs?.[id]) { try { await cloud.db.doc('jobs/' + id).delete(); } catch {} } else { const l = { ...store.get().jobsLocal }; delete l[id]; setLJ(l); } }
function watchJobs() {
  try { cloud.db.collection('jobs').onSnapshot(q => { const jobs = {}; q.docs.forEach(d => { jobs[d.id] = d.data(); }); store.set({ jobs }); }, () => {}); } catch {}
  try { cloud.db.collection('codes').onSnapshot(q => { const codes = {}; q.docs.forEach(d => { codes[d.id] = d.data().p; }); store.set({ codes }); }, () => {}); } catch {}
}

/* Barcodes. A code can come from the product, or be learned the first time a shopper scans a real pack. */
const ean = d12 => d12 + (10 - [...d12].reduce((t, c, i) => t + +c * (i % 2 ? 3 : 1), 0) % 10) % 10;
const normCode = c => { c = String(c).replace(/\D/g, ''); return c.length === 12 ? '0' + c : c; };
const codeOwner = (c, cat, s) => { c = normCode(c); const p = cat.products.find(p => p.barcode && normCode(p.barcode) === c); return p?.id || s.codes?.[c] || s.learn?.[c] || null; };
const learnCode = (c, pid) => { c = normCode(c); if (LIVE) { store.set(o => ({ codes: { ...(o.codes || {}), [c]: pid } })); return; } store.set(o => ({ learn: { ...(o.learn || {}), [c]: pid } })); if (cloud.db) cloud.db.doc('codes/' + c).set({ p: pid }).catch(() => {}); };

/* An item as it stands now, with the customer's answer about a swap applied */
const jobItems = (job, cat) => Object.entries(job.items || {}).map(([k, i]) => {
  const a = job.ans?.[k]; let it = { k, ...i };
  if (i.st === 'ask' && a === 'yes') it = { ...it, was: i.id, id: i.swap, price: i.sprice, st: 'todo' }; else if (i.st === 'ask' && a === 'no') it = { ...it, st: 'out' };
  return { ...it, p: cat.byId[it.id] || { id: it.id, name: i.name, aisle: 1, price: i.price, shape: 'box', c1: '#E9B93A', c2: '#0E3B2E', size: 1, unit: 'ea' } };
}).sort((a, b) => a.p.aisle - b.p.aisle || a.k.localeCompare(b.k));
const goods = its => its.filter(i => i.st === 'done').reduce((t, i) => t + i.got * i.price, 0);
const feesOf = job => (job.fee || 0) + (job.del || 0);
const STAGES = [['booked', 'Booked'], ['picking', 'Shopping'], ['till', 'Paying'], ['paid', 'Paid'], ['courier', 'On the way'], ['delivered', 'Delivered']];
const stageOf = j => STAGES.findIndex(x => x[0] === j.status);
const first = n => String(n || '').split(' ')[0];
const kmBetween = (a, b) => { const r = x => x * Math.PI / 180, h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const nearTo = (areaId, role, cat) => {
  if (LIVE) return store.get().near?.[role + areaId] || []; const a = AREAS.find(x => x.id === areaId); if (!a) return []; return cat.people.filter(p => p.role === role && p.on !== false).map(p => { const b = AREAS.find(x => x.id === p.area); return b && { ...p, km: kmBetween(a, b), at: b }; }).filter(p => p && p.km < 25).sort((x, y) => x.km - y.km); };
const kmTxt = k => k < .5 ? 'In your area' : 'About ' + (k < 10 ? k.toFixed(1) : Math.round(k)) + ' km away';
const Face = ({ p, c = '' }) => p?.img ? html`<span className=${'face ' + c}><img src=${p.img} alt="" /></span>` : html`<span className=${'face ' + c} style=${{ background: p?.tone || '#E8674B' }} aria-hidden="true">${String(p?.name || '?').split(' ').map(x => x[0]).slice(0, 2).join('')}</span>`;
const beep = ok => { try { const A = beep.a ||= new (window.AudioContext || window.webkitAudioContext)(), o = A.createOscillator(), g = A.createGain(); o.frequency.value = ok ? 1180 : 210; o.type = ok ? 'sine' : 'square'; g.gain.setValueAtTime(.12, A.currentTime); g.gain.exponentialRampToValueAtTime(.001, A.currentTime + (ok ? .16 : .34)); o.connect(g).connect(A.destination); o.start(); o.stop(A.currentTime + .36); } catch {} try { navigator.vibrate?.(ok ? 60 : [90, 60, 90]); } catch {} };

/* ---------- customer: find a shopper ---------- */
function Send() {
  const { s, cat, rows, open, packsFor, money, toast, close } = useShop(), me = s.me || {}, area = me.area || '', set = o => store.set(x => ({ me: { ...(x.me || {}), ...o } }));
  const fromCart = rows.map(r => ({ id: r.p.id, q: r.q })), fromList = open.filter(l => l.p.stock).map(l => ({ id: l.p.id, q: packsFor(l) })), [src, setSrc] = useState(fromCart.length ? 'cart' : 'list'), list = src === 'cart' ? fromCart : fromList;
  const near = nearTo(area, 'shopper', cat), [pick, setPick] = useState(null), who = near.find(p => p.id === pick), [form, setForm] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { if (LIVE) askNear(area, 'shopper'); }, [area, s.user?.id]);
  const est = list.reduce((t, i) => t + i.q * cat.byId[i.id].price, 0), del = +cat.settings.delivery || 0, mine = s.myJob && allJobs(s)[s.myJob], live = mine && !['delivered', 'cancelled'].includes(mine.status);
  const maxKm = Math.max(4, ...near.map(p => p.km));
  const book = async e => {
    e.preventDefault(); if (!me.name?.trim() || !me.phone?.trim() || !me.addr?.trim()) return setErr('Fill in your name, phone and address so the rider can find you.');
    setBusy(true); const id = 'j' + Date.now().toString(36), items = {}; list.forEach((i, n) => { const p = cat.byId[i.id]; items['i' + pad2(n)] = { id: p.id, name: p.name, price: p.price, q: i.q, got: 0, st: 'todo' }; });
    let made; try { made = await createJob({ id, no: 'S' + String(Date.now()).slice(-5), t: Date.now(), status: 'booked', shopper: who.id, sname: who.name, fee: +who.fee || 0, del, est, who: { name: me.name.trim(), phone: me.phone.trim(), addr: me.addr.trim(), area }, note: me.note?.trim() || '', pin: String(1000 + Math.floor(Math.random() * 9000)), items, ans: {}, src }); } catch (x) { setBusy(false); return setErr(x.message); }
    store.set(src === 'cart' ? { cart: {} } : { recipes: {}, have: {}, extra: {} }); go('job-' + (LIVE ? made : id));
  };
  if (!fromCart.length && !fromList.length) return html`<div className="send"><section className="shead"><h1>Send a shopper</h1><p>Someone nearby picks your list, pays at the till with your approval and hands it to a rider.</p></section>${live && html`<a className="btn y resume" href=${'#job-' + s.myJob}>Open my shopping job</a>`}<div className="empty"><${Bag} /><h2>Start with a list</h2><p className="mut">Put things in your trolley, or pick a CHIKAFU recipe.</p><a className="btn" href="#quick">Quick Shop</a><a className="btn o" href="#ai">Ask AI Shop</a></div></div>`;
  return html`<div className="send"><section className="shead"><h1>Send a shopper</h1><label className="where">Where are you?<select id="my-area" value=${area} onChange=${e => { set({ area: e.target.value }); setPick(null); }}><option value="">Choose your area</option>${[...new Set(AREAS.map(a => a.city))].map(c => html`<optgroup key=${c} label=${c}>${AREAS.filter(a => a.city === c).map(a => html`<option key=${a.id} value=${a.id}>${a.name}</option>`)}</optgroup>`)}</select></label></section>
    ${LIVE && !s.user && html`<${SignIn} why="Then we can show you who is nearby and keep your address private." />`}${live && html`<a className="btn y resume" href=${'#job-' + s.myJob}>You already have a shopper out. Open that job</a>`}
    ${area && (!LIVE || s.user) && html`<div className="sgrid"><div className="radar" role="img" aria-label=${near.length + ' shoppers near you'}><i /><i /><i /><${Bag} />${near.map((p, k) => { const a = k * 2.4 + .6, d = 23 + 17 * p.km / maxKm; return html`<button key=${p.id} className=${pick === p.id ? 'on' : ''} style=${{ left: 50 + Math.cos(a) * d + '%', top: 50 + Math.sin(a) * d * .92 + '%' }} onClick=${() => setPick(p.id)} aria-label=${'Choose ' + p.name}><${Face} p=${p} /></button>`; })}</div>
      <div className="slist">${near.map(p => html`<button key=${p.id} className="sper" aria-pressed=${pick === p.id} onClick=${() => setPick(p.id)}><${Face} p=${p} /><span><b>${p.name}</b><span className="mut sm">${kmTxt(p.km)}, ${p.at.name}</span><span className="sm">${p.about}</span></span><b className="num">${money(+p.fee || 0)}</b></button>`)}${!near.length && html`<p>No shoppers on duty near you right now. Try a neighbouring area.</p>`}<p className="mut sm">${LIVE ? '' : 'Sample shoppers for this demo. '}Distances are rough, from suburb to suburb.</p></div></div>`}
    ${who && html`<div className="sbar"><span><b>${who.name}</b><span className="sm num">${list.length} ${list.length === 1 ? 'product' : 'products'}, about ${money(est + del + (+who.fee || 0))} in all</span></span><button className="btn y" onClick=${() => setForm(true)}>Book ${first(who.name)}</button></div>`}
    ${form && who && html`<${Drawer} title=${'Book ' + first(who.name)} onClose=${() => setForm(false)} foot=${html`<div className="sum"><span>Shopping, about</span><span className="num">${money(est)}</span></div><div className="sum"><span>Shopper</span><span className="num">${money(+who.fee || 0)}</span></div><div className="sum"><span>Rider</span><span className="num">${money(del)}</span></div><div className="sum big"><span>About</span><span className="num">${money(est + del + (+who.fee || 0))}</span></div>${err && html`<p role="alert" style=${{ color: '#B42318', fontWeight: 600 }}>${err}</p>`}<button className="btn y w" form="bk" disabled=${busy}>Send ${first(who.name)}</button>`}>
      <form className="form" id="bk" onSubmit=${book} noValidate>${!LIVE && html`<p className="demo">Demo. No real shopper is sent and no money moves.</p>`}${fromCart.length > 0 && fromList.length > 0 && html`<div className="opt" role="group" aria-label="What to buy"><button type="button" aria-pressed=${src === 'cart'} onClick=${() => setSrc('cart')}>My trolley<br /><span className="mut sm">${fromCart.length} products</span></button><button type="button" aria-pressed=${src === 'list'} onClick=${() => setSrc('list')}>My CHIKAFU list<br /><span className="mut sm">${fromList.length} products</span></button></div>`}
      <label>Name<input id="sh-name" autoComplete="name" value=${me.name || ''} onChange=${e => set({ name: e.target.value })} /></label><label>Phone<input id="sh-phone" type="tel" autoComplete="tel" value=${me.phone || ''} onChange=${e => set({ phone: e.target.value })} /></label><label>Delivery address<textarea id="sh-addr" rows="2" value=${me.addr || ''} onChange=${e => set({ addr: e.target.value })} /></label><label>Note for ${first(who.name)}<input id="sh-note" value=${me.note || ''} placeholder="Ripe avocados, please" onChange=${e => set({ note: e.target.value })} /></label><p className="mut sm">Nothing is paid until ${first(who.name)} is at the till and you authorise the amount.</p></form><//>`}</div>`;
}

/* ---------- customer: follow the job ---------- */
const PAYS = ['EcoCash', 'InnBucks', 'Card'];
function Job({ id }) {
  const { s, cat, money, toast } = useShop(), job = allJobs(s)[id], [how0, setHow] = useState(null), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), auto = s.auto === id;
  useEffect(() => { if (!auto || !job) return; const t = setTimeout(() => autoStep(id, job, cat), job.status === 'courier' ? 4200 : 1300); return () => clearTimeout(t); }, [auto, job]);
  if (!job) return html`<div className="empty" style=${{ paddingTop: 90 }}><${Bag} /><h2>That job has finished</h2><a className="btn" href="#send">Send a shopper</a></div>`;
  const its = jobItems(job, cat), done = its.filter(i => i.st === 'done'), left = its.filter(i => i.st === 'todo'), asks = its.filter(i => i.st === 'ask'), n = first(job.sname), st = stageOf(job), ask = job.status === 'till' && job.pay && job.pay.no !== job.pay.n, tot = (job.pay?.till ?? goods(its)) + feesOf(job), rider = cat.people.find(p => p.id === job.rider), over = job.pay && job.pay.till > job.est * 1.1 + .01, how = how0 || (LIVE || cardOf(s).bal >= cents(tot) ? SHOPCARD : PAYS[0]), broke = LIVE && cardOf(s).bal < cents(tot);
  const authorise = async () => { if (LIVE) { setBusy(true); if (await patchJob(id, { status: 'paid' })) beep(true); setBusy(false); return; } setBusy(true); await new Promise(r => setTimeout(r, 1500)); const pts = ptsFor(job.pay.till, cat); if (how === SHOPCARD) { if (!cardMove({ t: 'pay', amt: -cents(tot), pts, note: 'Job ' + job.no })) { setBusy(false); toast('There is not enough on your card.'); return; } } else if (pts) cardMove({ t: 'points', pts, note: 'Points for job ' + job.no }); await patchJob(id, { status: 'paid', pay: { pts, how, ref: Math.random().toString(36).slice(2, 8).toUpperCase(), at: Date.now(), total: +tot.toFixed(2) } }); beep(true); setBusy(false); };
  const cancel = async () => { if (!sure) return setSure(true); if (LIVE && !(await patchJob(id, { status: 'cancelled' }))) return; const cart = { ...store.get().cart }; Object.values(job.items).forEach(i => { if (cat.byId[i.id]) cart[i.id] = Math.min(99, (cart[i.id] || 0) + i.q); }); store.set({ cart }); LIVE || dropJob(id); go('home'); toast('Job cancelled. Everything is back in your trolley.'); };
  const head = { booked: ['#EDB13C', '#181A18', `Waiting for ${n} to accept`], picking: ['#84BF57', '#181A18', asks.length ? `${n} has a question` : left.length ? `${n} is shopping` : `${n} is heading to the till`], till: ask ? ['#FFCC00', '#181A18', `Authorise ${money(tot)}`] : ['#E8674B', '#181A18', job.pay ? 'Payment not authorised' : `${n} is at the till`], paid: ['#7DBBE0', '#181A18', 'Paid. Finding a rider'], courier: ['#0E3B2E', '#fff', `${first(job.rname)} is on the way`], delivered: ['#FFCC00', '#181A18', 'Delivered. Enjoy!'] }[job.status] || ['#E8674B', '#181A18', 'Cancelled'];
  return html`<div className="job"><section className="jh" style=${{ background: head[0], color: head[1] }} aria-live="polite"><p className="num">Job ${job.no}</p><h1 key=${head[2]} className="tb">${head[2]}</h1>
      ${job.status === 'picking' && html`<div className="jp"><i style=${{ width: (its.length - left.length) / its.length * 100 + '%' }} /></div><p className="num">${done.length} of ${its.length} scanned</p>`}
      ${ask && html`<div className="auth"><div className="sum"><span>At the till</span><span className="num">${money(job.pay.till)}</span></div><div className="sum"><span>Shopper and rider</span><span className="num">${money(feesOf(job))}</span></div><p className="sm">${over ? `That is ${money(job.pay.till - job.est)} more than the estimate of ${money(job.est)}. Check the items below first.` : `The estimate for the shopping was ${money(job.est)}.`}</p><${PayWith} total=${tot} how=${how} set=${setHow} others=${LIVE ? [] : PAYS} /><button className="btn w" disabled=${busy || broke} onClick=${authorise}>${busy ? 'Confirming payment' : `Authorise ${money(tot)}`}</button><button className="btn o w" disabled=${busy} onClick=${() => patchJob(id, { pay: { no: job.pay.n } })}>Not yet</button>${!LIVE && html`<p className="sm">Demo payment. No money moves.</p>`}</div>`}
      ${job.status === 'till' && !ask && html`<p>${job.pay ? `${n} can check the total and ask you again.` : 'The total is on its way to you.'}</p>`}
      ${job.status === 'courier' && html`<div className="pin"><span>Give the rider this code at the door</span><b className="num">${job.pin}</b></div><p>${job.bags} ${job.bags === 1 ? 'bag' : 'bags'}${rider ? ', ' + rider.about.toLowerCase() : ''}</p>`}
      ${job.status === 'delivered' && html`<p>${money(job.pay?.total || tot)} paid with ${job.pay?.how}, reference ${job.pay?.ref}.${job.pay?.pts > 0 ? ` You earned ${job.pay.pts} points.` : ''}</p>`}</section>
    <ol className="stg">${STAGES.map(([k, t], i) => html`<li key=${k} className=${i < st ? 'ok' : i === st ? 'now' : ''} aria-current=${i === st ? 'step' : undefined}><i>${i < st && html`<${Ic} n="check" />`}</i>${t}</li>`)}</ol>
    <div className="jb2">${asks.map(i => { const w = cat.byId[i.swap]; return html`<div className="swap" key=${i.k}><h3>${i.p.name} is not on the shelf</h3>${w ? html`<div className="sw2"><${Pack} p=${w} /><span><b>${w.name}</b><span className="num">${money(i.sprice)}${i.sprice !== i.price ? `, ${money(Math.abs(i.sprice - i.price))} ${i.sprice > i.price ? 'more' : 'less'}` : ', same price'}</span></span></div><div className="two"><button className="btn" onClick=${() => patchJob(id, { ans: { [i.k]: 'yes' } })}>Swap it</button><button className="btn o" onClick=${() => patchJob(id, { ans: { [i.k]: 'no' } })}>Leave it out</button></div>` : ''}</div>`; })}
      <div className="jit">${its.map(i => html`<div key=${i.k} className=${'ji s-' + i.st}><${Pack} p=${i.p} /><span><b>${i.p.name}</b><span className="sm num">${i.st === 'done' ? (i.got < i.q ? `Only ${i.got} of ${i.q} found` : i.q > 1 ? i.q + ' in the trolley' : 'In the trolley') + (i.by === 'eye' ? ', checked by eye' : ', scanned') : i.st === 'out' ? 'Left out' : i.st === 'ask' ? 'Waiting for your answer' : 'To find' + (i.q > 1 ? ', ' + i.q : '')}</span></span>${i.st === 'done' && html`<${Ic} n="check" />`}</div>`)}</div>
      ${!LIVE && html`<div className="demo2"><b>Demo controls</b><p className="sm">${s.jobs?.[id] ? 'Each person sees their own screen. Open the others here, or open this shop on a second phone and go to Shopper sign-in.' : 'This job is saved on this phone only. Open the other screens here.'}</p><div className="two"><a className="btn o" href=${'#pick-' + id}>Shopper's screen</a>${['courier', 'delivered'].includes(job.status) ? html`<a className="btn o" href=${'#ride-' + id}>Rider's screen</a>` : html`<button className="btn o" onClick=${() => store.set({ auto: auto ? null : id })}>${auto ? 'Stop the demo shopper' : 'Play the shopper for me'}</button>`}</div>${auto && html`<p className="sm">Playing the shopper. You still authorise the payment yourself.</p>`}</div>`}
      ${job.status === 'delivered' ? html`<button className="btn w" onClick=${() => { dropJob(id); go('home'); }}>${LIVE ? 'Done' : 'Done. Remove my details'}</button>` : st < 2 && html`<button className="btn w" style=${{ background: 'none', color: '#B42318' }} onClick=${cancel}>${sure ? 'Tap again to cancel the job' : 'Cancel this job'}</button>`}</div></div>`;
}
/* plays the shopper and the rider when there is only one phone in the room */
function autoStep(id, job, cat) {
  const its = jobItems(job, cat), next = its.find(i => i.st === 'todo');
  if (job.status === 'booked') return patchJob(id, { status: 'picking' });
  if (job.status === 'picking' && next) { beep(true); return patchJob(id, { items: { [next.k]: { st: 'done', got: next.q, id: next.id, price: next.price, by: 'scan' } } }); }
  if (job.status === 'picking' && !its.some(i => i.st === 'ask') && its.some(i => i.st === 'done')) return patchJob(id, { status: 'till', pay: { till: +goods(its).toFixed(2), n: 1, no: 0 } });
  if (job.status === 'paid') { const r = nearTo(job.who.area, 'rider', cat)[0]; return patchJob(id, { status: 'courier', rider: r?.id || '', rname: r?.name || 'The rider', bags: Math.max(1, Math.ceil(its.length / 6)) }); }
  if (job.status === 'courier') { store.set({ auto: null }); return patchJob(id, { status: 'delivered' }); }
}
/* follows the customer around the shop while someone is out for them */
function JobBar({ mode }) {
  const { s, cat, money } = useShop(), job = s.myJob && allJobs(s)[s.myJob]; if (!job || ['delivered', 'cancelled'].includes(job.status) || ['job', 'pick', 'ride', 'codes', 'send'].includes(mode)) return null;
  const its = jobItems(job, cat), asks = its.some(i => i.st === 'ask'), pay = job.status === 'till' && job.pay && job.pay.no !== job.pay.n, n = first(job.sname);
  return html`<a className=${'jbar ' + mode + (pay || asks ? ' hot' : '')} href=${'#job-' + s.myJob}><i />${pay ? 'Authorise ' + money(job.pay.till + feesOf(job)) : asks ? n + ' has a question' : { booked: 'Waiting for ' + n, picking: `${n}: ${its.filter(i => i.st === 'done').length} of ${its.length} scanned`, till: n + ' is at the till', paid: 'Paid. Finding a rider', courier: first(job.rname) + ' is on the way' }[job.status]}<${Ic} n="right" /></a>`;
}
