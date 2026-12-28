/* AI Shop. Uses Claude when the page can reach it; otherwise this built-in planner works offline. */
const KITS = {
  braai: { rx: /braai|bbq|barbecue|cookout|grill|party|hosting/, say: n => `Braai sides and drinks for ${n}: sadza, slaw, beans, bread and cold cordial. We don't stock meat yet, so that is the one thing to bring.`, items: [['roller', 20], ['cabbage', 8], ['mayo', 12], ['market', 5], ['bread', 5], ['baked', 4], ['mazoe', 20], ['creamsoda', 20], ['maca', 20]] },
  breakfast: { rx: /breakfast|porridge|morning/, say: n => `A week of breakfasts for ${n}.`, items: [['bread', 2], ['eggs', 4], ['pnpmilk', 1.5], ['tea', 12], ['bsugar', 10], ['pb', 4], ['baked', 2]] },
  lunchbox: { rx: /lunch ?box|school|sandwich/, say: n => `School lunches for ${n} for about a week. The peanut butter contains peanuts, so check the school's rules first.`, items: [['bread', 1.5], ['pb', 4], ['eggs', 6], ['mayo', 8], ['market', 4], ['cran', 2]] },
  clean: { rx: /clean|laundry|wash|household|bathroom/, say: () => 'Laundry, bathroom and toothpaste, sorted.', items: [['laundry', 4], ['dettol', 2], ['loo', 6], ['colgate', 4]] },
  month: { rx: /month|stock ?up|bulk|groceries for|weekly|week'?s|ration/, say: n => `The big shop for ${n}, built around staples.`, items: [['roller', 4], ['oil', 4], ['rice', 3], ['bsugar', 4], ['salt', 8], ['beans', 1.5], ['maca', 6], ['royco', 1.5], ['market', 2], ['cabbage', 3], ['eggs', 5], ['pnpmilk', 1.5], ['tea', 6], ['laundry', 4], ['dettol', 2], ['colgate', 4], ['loo', 6]] }
};
/* left out when someone asks for meat free, or for vegan */
const NOT_VEG = ['royco'], NOT_VEGAN = ['royco', 'milk', 'pnpmilk', 'eggs', 'mayo'];
const norm = t => t.toLowerCase().replace(/[^a-z0-9$ ]/g, ' ').replace(/\s+/g, ' ').trim();
const ALIAS = { mealie: 'roller', 'mealie meal': 'roller', 'maize meal': 'roller', hupfu: 'roller', upfu: 'roller', meal: 'roller', sadza: 'roller', milk: 'pnpmilk', bread: 'bread', loaf: 'bread', eggs: 'eggs', egg: 'eggs', oil: 'oil', rice: 'rice', sugar: 'bsugar', 'white sugar': 'wsugar', 'brown sugar': 'bsugar', salt: 'salt', pasta: 'spag', macaroni: 'maca', tea: 'tea', mazoe: 'mazoe', cordial: 'mazoe', 'orange crush': 'mazoe', 'cream soda': 'creamsoda', juice: 'cran', cranberry: 'cran', gravy: 'royco', usavi: 'royco', 'baked beans': 'baked', beans: 'beans', 'peanut butter': 'pb', dovi: 'pb', mayo: 'mayo', mayonnaise: 'mayo', greens: 'cabbage', cabbage: 'cabbage', tomatoes: 'market', tomato: 'market', onion: 'market', onions: 'market', avocado: 'market', avocados: 'market', avo: 'market', vegetables: 'market', toothpaste: 'colgate', colgate: 'colgate', 'washing powder': 'laundry', 'laundry soap': 'laundry', 'toilet paper': 'loo', 'toilet rolls': 'loo', tissue: 'loo', tissues: 'loo', soap: 'dettol' };
function findProduct(t, cat) {
  t = norm(t); if (t.length < 3) return null;
  for (const k of [t, t.replace(/s$/, '')]) if (ALIAS[k] && cat.byId[ALIAS[k]]) return cat.byId[ALIAS[k]];
  const w = t.split(' ').filter(x => x.length > 2 && !/^(some|pack|packs|the|and|bag|bottle|box|please|need|want|add|get|for|of)$/.test(x)).map(x => x.replace(/(es|s)$/, '')); if (!w.length) return null;
  let best = null, top = 0;
  for (const p of cat.products) { const n = norm(p.name).split(' '), sc = w.filter(x => n.some(y => y.startsWith(x))).length / w.length; if (sc > top) { top = sc; best = p; } }
  if (top >= .6) return best;
  for (const k of Object.keys(ALIAS).sort((a, b) => b.length - a.length)) if (ALIAS[k] && (' ' + t + ' ').includes(' ' + k + ' ')) return cat.byId[ALIAS[k]] || null;
  return null;
}
const recipeItems = (id, n, cat) => listLines({ recipes: { [id]: n }, have: {}, extra: {}, cart: {} }, cat).map(l => ({ id: l.p.id, qty: l.q }));
const sumItems = (it, cat) => it.reduce((t, i) => t + (cat.byId[i.id]?.price || 0) * i.qty, 0);

function planLocal(text, cat, money) {
  const t = text.toLowerCase(), n = Math.max(1, Math.min(60, +(t.match(/(\d+)\s*(?:people|ppl|guests|adults|friends|kids|children|of us|pax|servings)/) || t.match(/(?:family of|feed|for|serves?)\s+(?!\$)(\d+)(?!\s*(?:days|weeks|dollars|usd|zig|kg|l\b))/) || [])[1] || 4));
  const bm = t.match(/(?:\$|usd\s*|under\s+\$?|budget(?: of| is)?\s*\$?|less than\s+\$?)(\d+(?:\.\d+)?)/), budget = bm ? +bm[1] : 0;
  const vegan = /vegan|plant/.test(t), veg = vegan || /vegetarian|meat ?free|no meat/.test(t), avoid = vegan ? NOT_VEGAN : veg ? NOT_VEG : [];
  /* a pasted list */
  const bits = text.split(/[\n,;]+| and /i).map(x => x.trim()).filter(Boolean);
  if (bits.length > 1 || /^(add|get|buy)\b/.test(t)) {
    const found = [], miss = [];
    bits.forEach(b => { const q = b.match(/^(?:add|get|buy)?\s*(\d+)\s*(?:x|×)?\s+(?!kg|g\b|l\b|ml)/i), p = findProduct(b.replace(/^(add|get|buy)\s+/i, '').replace(/^\d+\s*(x|×)?\s*/i, ''), cat); p ? found.push({ id: p.id, qty: q ? Math.min(50, +q[1]) : 1 }) : miss.push(b); });
    if (found.length && found.length >= bits.length / 2) { const m = {}; found.forEach(f => m[f.id] = (m[f.id] || 0) + f.qty); return { text: `Matched ${found.length} of ${bits.length} things on your list.` + (miss.length ? ` I couldn't match: ${miss.join(', ')}.` : ''), items: Object.entries(m).map(([id, qty]) => ({ id, qty })), recipes: [], budget }; }
  }
  const words = norm(t).split(' ').filter(w => w.length > 3);
  const named = cat.recipes.find(r => norm(r.name).split(' ').some(w => w.length > 3 && words.includes(w)));
  const kit = !named && Object.values(KITS).find(k => k.rx.test(t));
  if (kit) {
    let items = kit.items.filter(([id]) => cat.byId[id]?.stock && !avoid.includes(id)).map(([id, per]) => ({ id, qty: Math.ceil(n / per) })), cut = 0;
    if (budget) while (items.length > 1 && sumItems(items, cat) > budget) { items.pop(); cut++; }
    return { text: kit.say(n) + (cut ? ` To stay under ${money(budget)} I left out ${cut} ${cut > 1 ? 'things' : 'thing'}, starting with the least essential.` : ''), items, recipes: [], budget };
  }
  if (named || veg || budget || /dinner|supper|meal|cook|eat|recipe|feed|tonight|hungry/.test(t)) {
    const pool = (named ? [named] : cat.recipes.filter(r => (!veg || r.veg) && (!vegan || r.vegan) && (named || !r.also) && (r.mins < 100 || !/tonight|quick/.test(t)))).map(r => { const items = recipeItems(r.id, n, cat); return { r, items, cost: sumItems(items, cat) }; }).sort((a, b) => a.cost - b.cost);
    if (pool.length) {
      const fit = budget ? pool.filter(p => p.cost <= budget) : pool, pick = fit.length ? fit[named ? 0 : budget ? fit.length - 1 : Math.floor(Math.random() * fit.length)] : pool[0];
      return { text: `${pick.r.name} for ${n}, about ${pick.r.mins} minutes. ${pick.r.blurb}` + (pick.r.also ? ` You will also need: ${pick.r.also.toLowerCase()} for every 4 people.` : '') + (budget && !fit.length ? ` This is the cheapest match I have, but it comes to more than ${money(budget)} if you start with an empty cupboard. Untick anything you already have.` : ''), items: pick.items, recipes: [{ id: pick.r.id, n }], budget };
    }
  }
  const p = findProduct(text, cat);
  if (p) return { text: `Found ${p.name}.`, items: [{ id: p.id, qty: 1 }], recipes: [], budget };
  return { text: "I didn't catch that one. Try a meal, a number of people and a budget, or paste your shopping list with one thing per line.", items: [], recipes: [], budget: 0 };
}

async function planAI(text, history, cat, s, money, signal) {
  if (!cloud.sample) return { ...planLocal(text, cat, money), off: true };
  const prompt = `You are the shopping helper inside a supermarket web app. Build a basket for the shopper using ONLY the catalogue ids below.
Rules: never name any supermarket or store, including this one. Reply in the shopper's language in at most 3 short sentences. Do not state a total: the app works it out. If a CHIKAFU recipe fits, return it in "recipes" with the number of people; the app adds its ingredients, so do not repeat them in "items". Respect diet, allergies and budget (prices are USD; 1 USD = ${cat.settings.rate} ZiG). Buy sensible pack counts. If something asked for is not stocked, say so. If the message is not about shopping or food, answer briefly and return empty arrays.
Return JSON only: {"reply":string,"recipes":[{"id":string,"people":number}],"items":[{"id":string,"qty":number}],"budget":number or 0 in USD}
CATALOGUE id|name|price USD
${cat.products.filter(p => p.stock).map(p => `${p.id}|${p.name}|${p.price}`).join('\n')}
RECIPES id|name|minutes|vegetarian or vegan|cost for 4 USD|also needed for 4 but not stocked
${cat.recipes.map(r => `${r.id}|${r.name}|${r.mins}|${r.vegan ? 'vegan' : r.veg ? 'yes' : 'no'}|${sumItems(recipeItems(r.id, 4, cat), cat).toFixed(2)}|${r.also || 'nothing'}`).join('\n')}
IN THE TROLLEY NOW: ${Object.entries(s.cart).map(([i, q]) => q + 'x ' + i).join(', ') || 'nothing'}
CONVERSATION
${history.slice(-6).map(m => (m.who === 'me' ? 'Shopper: ' : 'Helper: ') + m.text + (m.items?.length ? ' [basket: ' + m.items.map(i => i.qty + 'x ' + i.id).join(', ') + ']' : '')).join('\n')}
Shopper: ${text}`;
  try {
    const o = await cloud.sample.json(prompt, { modelTier: 'default', cache: false, signal });
    const recipes = (Array.isArray(o.recipes) ? o.recipes : []).filter(r => cat.recipes.some(x => x.id === r.id)).map(r => ({ id: r.id, n: Math.max(1, Math.min(60, Math.round(+r.people) || 4)) }));
    const m = {}, put = i => { if (cat.byId[i.id]) m[i.id] = Math.min(50, (m[i.id] || 0) + Math.max(1, Math.round(+i.qty) || 1)); };
    if (recipes.length) listLines({ recipes: Object.fromEntries(recipes.map(r => [r.id, r.n])), have: {}, extra: {}, cart: {} }, cat).forEach(l => put({ id: l.p.id, qty: l.q }));
    (Array.isArray(o.items) ? o.items : []).forEach(put);
    return { text: String(o.reply || 'Here is a basket.'), recipes, items: Object.entries(m).map(([id, qty]) => ({ id, qty })), budget: +o.budget || 0 };
  } catch (e) { if (signal?.aborted) throw e; return { ...planLocal(text, cat, money), off: true }; }
}
