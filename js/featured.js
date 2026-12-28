/* Featured: packs fanned in an arc on a colour field that changes with each one, then a wall of colour tiles. */
const CRUMB = { drop: 'M10 1c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14z', nut: 'M5 3c5-4 9 0 8 5 5 1 7 7 2 10S4 18 6 12C1 11 1 6 5 3z', chunk: 'M3 6 12 1l7 8-4 9-10 1-4-7z', flake: 'M2 10C5 3 14 1 19 7c-1 7-10 12-17 3z', leaf: 'M2 18C2 7 9 1 19 2c0 10-6 16-17 16zM4 17 15 6' };
const metaOf = p => FEATURED[p.id] || { tone: p.tone, crumb: '#FFCC00', kind: 'chunk', title: p.label || p.name };
const CRUMBS = Array.from({ length: 16 }, (_, i) => ({ l: (i * 37 + 7) % 100, t: (i * 53 + 11) % 92, s: 12 + (i * 29) % 26, d: 7 + (i * 13) % 7, r: (i * 71) % 360 }));

/* the pack leaps from where it was tapped into the trolley */
function flyTo(img, src) {
  const to = document.querySelector('.pill.t'); if (!img || !to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = img.getBoundingClientRect(), b = to.getBoundingClientRect(), n = new Image(); n.src = src; n.alt = '';
  Object.assign(n.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', objectFit: 'contain', zIndex: 95, pointerEvents: 'none' }); document.body.append(n);
  const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
  n.animate([{ transform: 'none' }, { transform: `translate(${x * .45}px,${y * .45 - 130}px) rotate(200deg) scale(.7)`, offset: .5 }, { transform: `translate(${x}px,${y}px) rotate(400deg) scale(.08)` }], { duration: 760, easing: 'cubic-bezier(.4,0,.5,1)' }).onfinish = () => { n.remove(); to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 260 }); };
}

function Featured() {
  const { cat, s, money, add } = useShop(), list = cat.products.filter(p => p.featured && p.stock), n = list.length;
  const [i, setI] = useState(0), [play, setPlay] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches), hold = useRef(false), box = useRef(), [info, setInfo] = useState(false), drag = useRef(null), seen = useRef(false), moved = useRef(false);
  const cur = n ? list[((i % n) + n) % n] : null, m = cur && metaOf(cur), ids = list.map(p => p.id);
  const [bg, setBg] = useState([m?.tone, m?.tone]);
  useEffect(() => { if (m) setBg(b => b[1] === m.tone ? b : [b[1], m.tone]); }, [m?.tone]);
  useEffect(() => { if (!box.current) return; const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; }, { threshold: .4 }); io.observe(box.current); return () => io.disconnect(); }, [n > 0]);
  useEffect(() => { if (!play || n < 2) return; const t = setInterval(() => { if (seen.current && !hold.current && !document.hidden && !location.hash.match(/^#[pr]-/)) setI(x => x + 1); }, 3200); return () => clearInterval(t); }, [play, n]);
  if (!n) return null;
  const go1 = d => setI(x => x + d), step = d => { setPlay(false); go1(d); };
  const place = k => { let d = (((k - i) % n) + n) % n; if (d > n / 2) d -= n; return d; };
  const grab = (p, e) => { flyTo(e.currentTarget.closest('.tile,.stage').querySelector(e.currentTarget.dataset.im || 'img'), p.img); add(p.id, 1); };
  return html`<section className="feat" aria-label="Featured products"><div className="stage" ref=${box} style=${{ background: bg[0] }} onPointerEnter=${() => hold.current = true} onPointerLeave=${() => hold.current = false} onFocus=${() => hold.current = true} onBlur=${() => hold.current = false}
      onKeyDown=${e => { e.key === 'ArrowRight' && step(1); e.key === 'ArrowLeft' && step(-1); }}
      onPointerDown=${e => { drag.current = e.clientX; moved.current = false; }} onPointerMove=${e => { if (drag.current === null) return; const dx = e.clientX - drag.current; if (Math.abs(dx) > 55) { step(dx < 0 ? 1 : -1); drag.current = e.clientX; moved.current = true; } }} onPointerUp=${() => drag.current = null} onPointerCancel=${() => drag.current = null}>
      <div className="flood" key=${bg[1]} style=${{ background: bg[1] }} /><div className="rings" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="crumbs" aria-hidden="true" key=${'c' + cur.id}>${CRUMBS.map((c, k) => html`<svg key=${k} viewBox="0 0 20 20" style=${{ left: c.l + '%', top: c.t + '%', width: c.s, height: c.s, animationDuration: c.d + 's', animationDelay: -k * .7 + 's', '--r': c.r + 'deg' }}><path d=${CRUMB[m.kind]} fill=${m.crumb} /></svg>`)}</div>
      <h2 className="fh">Featured this week</h2><b className="ghost" aria-hidden="true">${pad2((((i % n) + n) % n) + 1)}</b>
      <div className="fan">${list.map((p, k) => { const d = place(k), a = Math.abs(d); return html`<button key=${p.id} className=${'fp' + (d ? '' : ' on')} style=${{ '--d': d, '--a': a, zIndex: 20 - Math.round(a * 2), visibility: a > 4 ? 'hidden' : 'visible' }} data-far=${a > 1 ? (a > 2 ? '3' : '2') : undefined} tabIndex=${a > 1 ? -1 : 0} aria-label=${(d ? 'Bring forward ' : 'See ') + p.name} onClick=${() => { if (moved.current) return; d ? step(d) : openItem('p', p.id, ids); }}><span>${p.img ? html`<img src=${p.img} alt="" draggable="false" />` : html`<${Pack} p=${p} />`}</span></button>`; })}</div>
      <div className="fc" aria-live=${play ? 'off' : 'polite'}><div className="fti" key=${cur.id}><span>${m.title}</span></div><p className="num">${cur.name}, <b>${money(cur.price)}</b></p>
        <div className="fa"><button className="tib" onClick=${() => step(-1)} aria-label="Previous featured product"><${Ic} n="left" /></button><button className="tib" aria-expanded=${info} aria-controls="fnote" onClick=${() => { setInfo(!info); setPlay(false); }} aria-label=${info ? "Hide details" : "Show details"}><${Ic} n=${info ? "close" : "plus"} /></button><button className="btn y" data-im=".fp.on img" onClick=${e => grab(cur, e)}>${s.cart[cur.id] ? `Add another (${s.cart[cur.id]})` : 'Add to trolley'}</button><button className="tib" onClick=${() => step(1)} aria-label="Next featured product"><${Ic} n="right" /></button></div></div>
      <div className=${"fnote" + (info ? " on" : "")} id="fnote" onPointerDown=${e => e.stopPropagation()}><h3>${cur.name}</h3><p>${cur.blurb}</p><p className="num">${money(cur.price)}, aisle ${pad2(cur.aisle)}</p></div><button className="tib pp" onClick=${() => setPlay(!play)} aria-label=${play ? 'Pause the slideshow' : 'Play the slideshow'}><svg className="ic" viewBox="0 0 24 24"><path d=${play ? 'M8 5v14M16 5v14' : 'M7 4l13 8-13 8z'} /></svg></button></div>
    <div className="wall band"><div className="rh"><h2>Grab one</h2></div><div className="tiles">${list.map(p => { const f = metaOf(p), q = s.cart[p.id]; return html`<article className="tile" key=${p.id} style=${{ background: `radial-gradient(circle at 50% 56%, ${p.tone}b8, ${p.tone} 64%)`, backgroundColor: '#fff' }}><button className="tm" onClick=${() => openItem('p', p.id, ids)} aria-label=${'See ' + p.name}><b>${f.title}</b>${p.img ? html`<img src=${p.img} alt="" loading="lazy" />` : html`<${Pack} p=${p} />`}<span className="num">${money(p.price)}</span></button><button className="plus" onClick=${e => grab(p, e)} aria-label=${'Add ' + p.name + ' to trolley'}>${q ? html`<b className="num">${q}</b>` : html`<${Ic} n="plus" />`}</button></article>`; })}<a className="tile more" href="#quick"><${Bag} /><b>See everything</b></a></div></div></section>`;
}
