/* Shared pieces: icons, pictures, steppers, cards, drawers, top bar, Fold Menu */
const Ic = ({ n, c = '' }) => html`<svg className=${'ic ' + c} viewBox="0 0 24 24" aria-hidden="true"><path d=${IC[n]} /></svg>`;
const Svg = ({ s, c = 'pk' }) => html`<span className=${c} aria-hidden="true" dangerouslySetInnerHTML=${{ __html: s }} />`;
const Bag = ({ c = 'bagi' }) => html`<span className=${c} role="img" aria-label="Smiley shopping bag" dangerouslySetInnerHTML=${{ __html: BAG }} />`;
const Pack = React.memo(({ p, style }) => p.img ? html`<span className="pk" style=${style}><img src=${p.img} alt="" loading="lazy" decoding="async" /></span>` : html`<span className="pk" style=${style} aria-hidden="true" dangerouslySetInnerHTML=${{ __html: pack(p) }} />`);
const Plate = React.memo(({ r }) => r.img ? html`<img src=${r.img} alt="" />` : html`<span className="pk" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: plate(r) }} />`);

/* Views live on the hash so links and the back button work */
const useHash = () => { const [h, set] = useState(location.hash.slice(1)); useEffect(() => { const f = () => set(location.hash.slice(1)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return h; };
const nav = { base: '', set: null, from: null };
const openItem = (type, id, ids) => { if (!/^[pr]-/.test(location.hash.slice(1))) nav.from = document.activeElement; nav.set = ids; location.hash = type + '-' + id; };
const go = h => { location.hash = h; };

function useDialog(onClose) {
  const ref = useRef();
  useEffect(() => {
    const was = document.activeElement; ref.current?.focus(); document.body.classList.add('lock');
    const k = e => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'Tab' && ref.current) { const f = [...ref.current.querySelectorAll('button:not(:disabled),a[href],input,select,textarea')].filter(x => x.offsetParent); if (!f.length) return; if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === ref.current)) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
    };
    const el = ref.current; el.addEventListener('keydown', k);
    return () => { el.removeEventListener('keydown', k); if (!document.querySelector('.dr,.sp,.bs')) document.body.classList.remove('lock'); was?.isConnected && was.focus(); };
  }, []);
  return ref;
}
/* a round + that opens and closes a text box */
const Tog = ({ on, set, label, id }) => html`<button className="tog" aria-expanded=${on} aria-controls=${id} aria-label=${(on ? 'Hide ' : 'Show ') + label} onClick=${() => set(!on)}><${Ic} n="plus" /></button>`;
const Rev = ({ on, id, c = '', children }) => html`<div className=${'rev ' + c + (on ? ' on' : '')} id=${id}><div>${children}</div></div>`;
function Drawer({ title, children, foot, onClose, bottom }) {
  const ref = useDialog(onClose);
  return html`<div className="dbk" onClick=${onClose} /><section className=${"dr" + (bottom ? " bot" : "")} ref=${ref} tabIndex="-1" role="dialog" aria-modal="true" aria-label=${title}>
    <header><h2>${title}</h2><button className="tib" onClick=${onClose} aria-label="Close"><${Ic} n="close" /></button></header><div className="sc">${children}</div>${foot && html`<footer>${foot}</footer>`}</section>`;
}
const Step = ({ q, set, label, c = '' }) => html`<div className=${'step ' + c} role="group" aria-label=${label}><button onClick=${() => set(q - 1)} aria-label=${'One less ' + label}><${Ic} n="minus" /></button><span className="num" aria-live="polite">${q}</span><button onClick=${() => set(q + 1)} aria-label=${'One more ' + label}><${Ic} n="plus" /></button></div>`;
const AddBtn = ({ p, c = 'btn' }) => { const { s, add, setQty } = useShop(), q = s.cart[p.id] || 0; return !p.stock && !q ? html`<button className=${c} disabled>Out of stock</button>` : q ? html`<${Step} q=${q} set=${n => setQty(p.id, n)} label=${p.name} />` : html`<button className=${c} onClick=${() => add(p.id)} aria-label=${'Add ' + p.name + ' to trolley'}>Add</button>`; };

const bestIn = (p, cat) => { const g = cat.products.filter(x => x.group === p.group); return g.length > 1 && g.every(x => unitPrice(p) <= unitPrice(x)) && g.some(x => unitPrice(p) < unitPrice(x)); };
const onListFor = (p, lines) => lines.find(l => l.p.id === p.id && !l.got && !l.have);
function PCard({ p, ids }) {
  const { cat, money, lines } = useShop(), l = onListFor(p, lines);
  return html`<article className="pc"><${Heart} k=${'p-' + p.id} name=${p.name} /><div className="chips">${p.was > 0 && html`<span className="chip">Save ${money(p.was - p.price)}</span>`}${bestIn(p, cat) && html`<span className="chip g">Best value</span>`}${l && html`<span className="chip c">On your list</span>`}</div>
    <button className="bn" onClick=${() => openItem('p', p.id, ids)} aria-label=${'See ' + p.name} tabIndex="-1"><${Pack} p=${p} /></button>
    <div className="bd"><button className="nm" onClick=${() => openItem('p', p.id, ids)}>${p.name}</button><div className="price num">${money(p.price)}${p.was > 0 && html`<s>${money(p.was)}</s>`}</div><div className="mut sm num">${money(unitPrice(p))} ${unitName(p)}</div><${AddBtn} p=${p} /></div></article>`;
}
function RCard({ r, ids }) {
  const { s, cat, money } = useShop(), n = s.recipes[r.id];
  return html`<div className="rcw"><${Heart} k=${'r-' + r.id} name=${r.name} /><button className="rc" onClick=${() => openItem('r', r.id, ids)}><span className="bn"><${Plate} r=${r} /><span className="chip">${r.mins} min</span></span><span className="tx"><h3>${r.name}</h3><span className="mut sm">${r.place}</span><span className="sm" style=${{ color: '#3b4039' }}>${r.blurb}</span><span className="ft"><span className="chip c">${money(sumItems(recipeItems(r.id, 4, cat), cat))} for 4</span>${r.veg && html`<span className="chip c">Meat free</span>`}${n && html`<span className="chip g">On your list</span>`}</span></span></button></div>`;
}
function Rail({ title, sub, more, children }) {
  const [on, setOn] = useState(false), id = 'n-' + title.replace(/\W/g, ''), ref = useRef(), mv = d => ref.current.scrollBy({ left: d * ref.current.clientWidth * .8, behavior: 'smooth' });
  return html`<div className="rh"><div className="tt"><h2>${title}</h2>${sub && html`<${Tog} on=${on} set=${setOn} id=${id} label=${"about " + title} />`}</div><div className="ar">${more}<button className="rnd" onClick=${() => mv(-1)} aria-label=${'Scroll ' + title + ' back'}><${Ic} n="left" /></button><button className="rnd" onClick=${() => mv(1)} aria-label=${'Scroll ' + title + ' forward'}><${Ic} n="right" /></button></div></div>${sub && html`<${Rev} on=${on} id=${id} c="txt"><p>${sub}</p><//>`}<div className="rail" ref=${ref}>${children}</div>`;
}

const searchAll = (q, cat) => { const w = norm(q).split(' ').filter(Boolean); if (!w.length) return { ps: [], rs: [] }; const hit = t => w.every(x => norm(t).split(' ').some(y => y.startsWith(x) || (x.length > 3 && y.startsWith(x.replace(/e?s$/, ''))))); const ps = cat.products.filter(p => hit(p.name + ' ' + (AISLES[p.aisle - 1]?.name || '') + ' ' + p.blurb)); ps.sort((a, b) => hit(b.name) - hit(a.name)); return { ps, rs: cat.recipes.filter(r => hit(r.name + ' ' + r.place + ' ' + r.blurb)) }; };
function Search({ cls, focus, done }) {
  const { cat, money } = useShop(), [q, setQ] = useState(''), [i, setI] = useState(-1), [show, setShow] = useState(false), box = useRef(), inp = useRef();
  useEffect(() => { focus && inp.current.focus(); const f = e => !box.current?.contains(e.target) && setShow(false); addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f); }, []);
  const { ps, rs } = searchAll(q, cat), list = [...rs.slice(0, 2).map(r => ({ r })), ...ps.slice(0, 5).map(p => ({ p }))];
  const pick = o => { setShow(false); done && done(); o.r ? openItem('r', o.r.id, cat.recipes.map(r => r.id)) : openItem('p', o.p.id, ps.map(p => p.id)); };
  const all = () => { quick.q = q; setShow(false); done && done(); location.hash === '#quick' ? dispatchEvent(new Event('quick')) : go('quick'); };
  return html`<div className=${'srch ' + cls} ref=${box}><${Ic} n="search" /><input ref=${inp} type="search" id=${'search-' + cls} placeholder="Search the store" aria-label="Search products and recipes" value=${q} onFocus=${() => setShow(true)} onChange=${e => { setQ(e.target.value); setShow(true); setI(-1); }} onKeyDown=${e => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(list.length - 1, i + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(-1, i - 1)); } if (e.key === 'Enter') { i >= 0 ? pick(list[i]) : q && all(); } if (e.key === 'Escape') { setShow(false); done && done(); } }} />
    ${show && q.trim() && html`<div className="drop">${list.map((o, k) => html`<button key=${k} className=${k === i ? 'on' : ''} onClick=${() => pick(o)}>${o.r ? html`<${Plate} r=${o.r} />` : html`<${Pack} p=${o.p} />`}<span><b>${(o.r || o.p).name}</b><span className="mut sm">${o.r ? 'CHIKAFU recipe, ' + o.r.mins + ' min' : money(o.p.price) + ', aisle ' + pad2(o.p.aisle)}</span></span></button>`)}${ps.length ? html`<button onClick=${all}><b>See all ${ps.length} in Quick Shop</b></button>` : !rs.length && html`<p style=${{ padding: 16 }}>Nothing matches "${q}". Try a simpler word.</p>`}</div>`}</div>`;
}

const MODES = [['explore', '01', 'Explore Store', 'Explore'], ['quick', '02', 'Quick Shop', 'Quick'], ['ai', '03', 'AI Shop', 'AI']];
function Top({ view, out, openMenu }) {
  const { s, cat, open, count, total, money, openPanel } = useShop(), [sr, setSr] = useState(false), cur = view.split('-')[0];
  return html`<header className="top"><button className=${'tib mb' + (out ? ' out' : '')} onClick=${openMenu} aria-label="Open menu" aria-expanded=${out} aria-controls="fold"><span><i /><i /><i /></span></button>
    <a href="#home" aria-label="Back to the entrance"><${Bag} c="logo" /></a>
    <nav className="modes" aria-label="Ways to shop">${MODES.map(([h, n, t]) => html`<a key=${h} href=${'#' + h} aria-current=${cur === h ? 'page' : undefined}><span>${n}</span>${t}</a>`)}<a className="ft" href="#featured" onClick=${() => location.hash === '#featured' && dispatchEvent(new Event('to-feat'))} aria-current=${cur === 'featured' ? 'page' : undefined}><${Ic} n="star" />Featured</a></nav>
    <${Search} cls="d" /><button className="tib m-only m-srch" onClick=${() => setSr(!sr)} aria-label="Search" aria-expanded=${sr}><${Ic} n="search" /></button>
    <button className="pill l" onClick=${() => openPanel('list')} aria-label=${'CHIKAFU List, ' + open.length + ' still to find'}><${Ic} n="pot" /><span className="lb">CHIKAFU List</span>${open.length > 0 && html`<span className="bdg num">${open.length}</span>`}</button>
    <div className="cur" role="group" aria-label="Currency">${['USD', 'ZiG'].map(c => html`<button key=${c} aria-pressed=${s.cur === c} aria-label=${s.cur === c ? c + ', tap to switch' : 'Show prices in ' + c} onClick=${() => store.set({ cur: s.cur === c ? (c === 'USD' ? 'ZiG' : 'USD') : c })}>${c}</button>`)}</div>
    <button className="pill t num" onClick=${() => openPanel('trolley')} aria-label=${'Trolley, ' + count + ' items, ' + money(total)}><${Ic} n="cart" /><span>${count}</span><span>${s.cur === 'USD' ? money(total) : html`<span className="cx">ZiG </span>${Math.round(total * cat.settings.rate).toLocaleString('en')}`}</span></button></header>
    ${sr && html`<div className="srow"><${Search} cls="m" focus done=${() => setSr(false)} /></div>`}`;
}

function Fold({ state, set, view }) {
  const { s, cat, open, count, total, money, openPanel, toast } = useShop(), [sure, setSure] = useState(false), [hide, setHide] = useState(false), out = state !== 'fold', first = useRef();
  useEffect(() => { let y = scrollY; const f = () => { const mob = innerWidth <= 1100; setHide(mob && scrollY > y + 4 && scrollY > 80); y = scrollY; }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => { if (out) first.current?.focus({ preventScroll: true }); setSure(false); }, [out]);
  const fold = () => { set('fold'); document.querySelector('.mb')?.focus(); }, after = () => innerWidth <= 1100 && set('fold');
  const cur = view.split('-')[0], It = ({ h, on, ic, t, d, b }) => { const inner = html`<${Ic} n=${ic} />${b > 0 && html`<span className="bdg">${b}</span>`}<span className="tx">${t}<small>${d}</small></span>`; return h ? html`<a href=${h} onClick=${after} aria-label=${t} aria-current=${on ? 'page' : undefined}>${inner}</a>` : html`<button onClick=${() => { after(); d !== undefined && it[t](); }} aria-label=${t}>${inner}</button>`; };
  const it = { 'CHIKAFU List': () => openPanel('list'), Trolley: () => openPanel('trolley'), Account: () => openPanel('account') }, deals = cat.products.filter(p => p.was).length;
  return html`${state === 'drawer' && html`<div className="fbk" onClick=${fold} />`}<nav id="fold" className=${'fold ' + (hide && state === 'rail' ? '' : out ? state : '')} aria-label="Menu" onKeyDown=${e => e.key === 'Escape' && fold()} inert=${out ? undefined : ''}>
    <button ref=${first} onClick=${fold} aria-label="Fold the menu away"><${Ic} n="close" /><span className="tx">Fold away</span></button>
    <button className="chv" onClick=${() => set(state === 'drawer' ? 'rail' : 'drawer')} aria-label=${state === 'drawer' ? 'Show icons only' : 'Show labels'}><${Ic} n="chev" /><span className="tx">Icons only</span></button><hr />
    ${It({ h: '#home', on: cur === 'home' || !cur, ic: 'home', t: 'Entrance', d: '6 aisles, 3 ways to shop' })}
    ${It({ h: '#featured', on: cur === 'featured', ic: 'star', t: 'Featured', d: cat.products.filter(p => p.featured).length + ' picks this week' })}
    ${It({ h: '#explore', on: cur === 'explore', ic: 'walk', t: 'Explore Store', d: 'Walk the aisles' })}
    ${It({ h: '#quick', on: cur === 'quick', ic: 'grid', t: 'Quick Shop', d: deals + ' on offer' })}
    ${It({ h: '#ai', on: cur === 'ai', ic: 'chat', t: 'AI Shop', d: cloud.sample ? 'Claude is ready' : 'Built-in planner' })}<hr />
    ${LIVE && It({ ic: 'person', t: 'Account', d: s.user ? s.user.name || s.user.email : 'Sign in or join', b: 0 })}
    ${It({ h: '#card', on: cur === 'card', ic: 'card', t: 'My card', d: money(cardOf(s).bal / 100) + ', ' + cardOf(s).pts + ' points' })}
    ${It({ h: s.myJob && allJobs(s)[s.myJob] ? '#job-' + s.myJob : '#send', on: cur === 'send' || cur === 'job', ic: 'send', t: 'Send a shopper', d: s.myJob && allJobs(s)[s.myJob] ? STAGES[stageOf(allJobs(s)[s.myJob])]?.[1] || 'Closed' : 'Someone shops for you' })}
    ${It({ ic: 'pot', t: 'CHIKAFU List', d: open.length ? open.length + ' still to find' : Object.keys(s.recipes).length ? 'All found' : 'No recipes yet', b: open.length })}
    ${It({ ic: 'cart', t: 'Trolley', d: count ? count + ' items, ' + money(total) : 'Empty', b: 0 })}<span className="gp" /><hr />
    ${It({ h: '#admin', ic: 'cog', t: 'Backstage', d: 'Edit prices and recipes' })}
    <button className="red" aria-label=${sure ? 'Tap again to clear everything' : 'Start again'} onClick=${() => { if (!sure) { set('drawer'); setTimeout(() => setSure(true)); return; } store.set({ cart: {}, recipes: {}, have: {}, extra: {}, chat: [] }); setSure(false); fold(); toast('Trolley, list and chat cleared'); }}><${Ic} n="trash" /><span className="tx">${sure ? 'Tap again to clear' : 'Start again'}<small>Clears trolley, list and chat</small></span></button></nav>`;
}
const Handle = ({ items = [] }) => html`<div className="handle" aria-hidden="true"><div className="in">${items.slice(-7).map(r => html`<${Pack} key=${r.p.id} p=${r.p} />`)}</div>
  <svg viewBox="0 0 1000 74" preserveAspectRatio="none"><defs><linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8d9698" /><stop offset=".25" stopColor="#ffffff" /><stop offset=".55" stopColor="#b9c0c2" /><stop offset="1" stopColor="#636c6e" /></linearGradient></defs>
  <path d="M0 46H1000M0 62H1000" stroke="#aeb6b8" strokeWidth="2.500" />${[...Array(41)].map((_, i) => html`<path key=${i} d=${'M' + (i * 25) + ' 38L' + (500 + (i * 25 - 500) * 1.03) + ' 74'} stroke="#c3cacc" strokeWidth="1.600" />`)}
  <path d="M60 30 44 74M940 30l16 44" stroke="url(#mt)" strokeWidth="12" /><rect x="20" y="18" width="960" height="25" rx="12" fill="url(#mt)" /><rect x="330" y="15" width="340" height="31" rx="14" fill="#0E3B2E" /><rect x="330" y="19" width="340" height="5" rx="2.500" fill="#ffffff" opacity=".2" /></svg><${Bag} c="bagi lg" /></div>`;
