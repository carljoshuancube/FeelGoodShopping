function App() {
  const h = useHash(), ctx = useShop(), { ui, s, close } = ctx, over = /^([pr])-(.+)$/.exec(h), adm = h === 'admin';
  if (!over && !adm) nav.base = h;
  const view = nav.base, mode = view.split('-')[0], n = Math.max(1, Math.min(6, +view.split('-')[1] || 1)), arg = view.split('-')[1], out = s.menu !== 'fold', set = menu => store.set({ menu });
  const toFeat = () => setTimeout(() => { const e = document.querySelector('.stage'); e && scrollTo({ top: e.getBoundingClientRect().top + scrollY - document.querySelector('.top').offsetHeight, behavior: 'smooth' }); }, 60);
  useEffect(() => { addEventListener('to-feat', toFeat); return () => removeEventListener('to-feat', toFeat); }, []);
  useEffect(() => { if (over || adm) return; if (mode === 'featured') toFeat(); else scrollTo(0, 0); }, [mode, adm ? 0 : n]);
  useEffect(() => { close(); }, [h]);
  useEffect(() => { const f = () => ctx.openPanel('account'); addEventListener('reset-pass', f); return () => removeEventListener('reset-pass', f); }, []);
  useEffect(() => { const f = e => ctx.toast(e.detail || 'Not saved. Check your connection and try again.'); addEventListener('joberr', f); return () => removeEventListener('joberr', f); }, []);
  if (['pick', 'ride'].includes(mode) && !over && !adm) return html`${mode === 'ride' ? html`<${Ride} id=${arg} />` : arg ? html`<${Pick} key=${arg} id=${arg} />` : html`<${PickHome} />`}${ui.panel === 'account' && html`<${AccountPanel} />`}${ui.toast && html`<div className="toast" role="status">${ui.toast.msg}</div>`}`;
  return html`<div className=${'shell' + (out ? ' railout' : '')}><${Top} view=${view} out=${out} openMenu=${() => set(out ? 'fold' : 'rail')} /><main>${mode === 'explore' ? html`<${Explore} n=${n} />` : mode === 'quick' ? html`<${Quick} />` : mode === 'ai' ? html`<${AI} />` : mode === 'card' ? html`<${CardPage} />` : mode === 'send' ? html`<${Send} />` : mode === 'job' ? html`<${Job} key=${arg} id=${arg} />` : mode === 'codes' ? html`<${Codes} />` : html`<${Home} />`}</main></div>
    <${Fold} state=${s.menu} set=${set} view=${view} />
    <${JobBar} mode=${mode} />${over && html`<${Spotlight} type=${over[1]} id=${over[2]} />`}${adm && html`<${Backstage} />`}
    ${ui.panel === 'list' && html`<${ListPanel} />`}${ui.panel === 'start' && html`<${StartPanel} />`}${ui.panel === 'aisles' && html`<${AislesPanel} />`}${/^aisle-/.test(ui.panel || '') && html`<${AislePanel} n=${+ui.panel.slice(6)} />`}${ui.panel === 'account' && html`<${AccountPanel} />`}${ui.panel === 'load' && html`<${LoadPanel} />`}${ui.panel === 'trolley' && html`<${TrolleyPanel} />`}
    ${ui.toast && html`<div className="toast" role="status">${ui.toast.msg}${ui.toast.act && html`<button onClick=${ui.toast.act.f}>${ui.toast.act.t}</button>`}</div>`}`;
}
if (LIVE && /[?&]token=/.test(location.search)) setTimeout(() => dispatchEvent(new Event('reset-pass')), 300);
initCloud();
ReactDOM.createRoot(document.getElementById('root')).render(html`<${ShopProvider}><${App} /><//>`);
