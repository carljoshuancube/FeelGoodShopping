/* Nutrition panel for product cards. These are SAMPLE figures (rough values for each kind of food), not read off the packs.
   id | serving in g, ml or pieces | serving in words | per 100 g or ml: kcal, fat, saturated, cholesterol mg, sodium mg, carbs, fibre, sugars, added sugars, protein, vitamin D mcg, calcium mg, iron mg, potassium mg */
const NUT_RAW = `roller|75|1/2 cup dry|365,3.5,0.5,0,5,75,6,1.2,0,8.5,0,8,3.5,220
rice|50|1/4 cup dry|355,0.8,0.2,0,5,79,1.4,0.2,0,7.5,0,20,1,150
wsugar|5|1 teaspoon|400,0,0,0,1,100,0,100,100,0,0,1,0,2
bsugar|5|1 teaspoon|390,0,0,0,20,97,0,96,96,0.1,0,60,1,120
oil|15|1 tablespoon|820,91,13,0,0,0,0,0,0,0,0,0,0,0
salt|1|1/4 teaspoon|0,0,0,0,38700,0,0,0,0,0,0,24,0.3,8
beans|50|1/4 cup dry|335,1.2,0.2,0,10,60,16,2.5,0,21,0,110,5.5,1300
spag|75|1 plate dry|355,1.5,0.3,0,5,72,3,3,0,12,0,20,1.5,220
maca|75|3/4 cup dry|355,1.5,0.3,0,5,72,3,3,0,12,0,20,1.5,220
bread|70|2 slices|245,2,0.4,0,430,46,4,3,2,9,0,60,2.5,130
lobels|70|2 slices|245,2,0.4,0,430,46,4,3,2,9,0,60,2.5,130
milk|250|1 glass|62,3.4,2.2,11,45,4.8,0,4.8,0,3.2,0.1,120,0,150
pnpmilk|250|1 glass|62,3.4,2.2,11,45,4.8,0,4.8,0,3.2,0.1,120,0,150
eggs|1|1 egg|145,10,3.1,370,140,0.8,0,0.4,0,12.5,2,55,1.8,135
mazoe|50|50 ml before mixing|130,0,0,0,30,32,0,31,28,0,0,4,0,40
mazoe6|50|50 ml before mixing|130,0,0,0,30,32,0,31,28,0,0,4,0,40
creamsoda|50|50 ml before mixing|130,0,0,0,30,32,0,32,32,0,0,2,0,3
tea|1|1 bag, brewed|10,0,0,0,10,2,0,0,0,0,0,5,0,350
cran|200|1 glass|48,0.1,0,0,6,11.5,0.3,11,0,0.2,0,8,0.2,90
royco|10|1 tablespoon|300,5,2.5,1,6500,55,2,8,5,8,0,60,2,250
baked|130|1/2 cup|72,0.5,0.1,0,370,14,5,5,4,4.8,0,45,1.4,270
pb|30|2 tablespoons|610,50,8.5,0,380,15,7,7,4,25,0,50,2,620
mayo|15|1 tablespoon|420,41,5,30,750,12,0.2,9,8,0.8,0.1,10,0.2,20
cabbage|0.1|1 cup, 90 g|25,0.1,0,0,18,5.2,2.5,3.2,0,1.3,0,40,0.5,170
market|100|1 mixed portion|65,4,0.6,0,5,7.5,2.8,2.8,0,1.2,0,14,0.4,280`;
/* grams in one piece, for things sold by the piece */
const PIECE = { eggs: 55, tea: 2.5, cabbage: 900 };
const NUT = Object.fromEntries(NUT_RAW.split('\n').map(l => { const [id, sv, words, v] = l.split('|'); return [id, { sv: +sv, words, v: v.split(',').map(Number) }]; }));
const NUT_ROWS = [['Total fat', 1, 'g', 78, 1], ['Saturated fat', 2, 'g', 20, 0], ['Cholesterol', 3, 'mg', 300, 1], ['Sodium', 4, 'mg', 2300, 1], ['Total carbohydrate', 5, 'g', 275, 1], ['Dietary fibre', 6, 'g', 28, 0], ['Total sugars', 7, 'g', 0, 0], ['Added sugars', 8, 'g', 50, 0], ['Protein', 9, 'g', 0, 1]];
const NUT_MIN = [['Vitamin D', 10, 'mcg', 20], ['Calcium', 11, 'mg', 1300], ['Iron', 12, 'mg', 18], ['Potassium', 13, 'mg', 4700]];
const NUT_ORDER = 'kcal, fat, saturated fat, cholesterol mg, sodium mg, carbs, fibre, sugars, added sugars, protein, vitamin D mcg, calcium mg, iron mg, potassium mg';

/* Works out the panel for one product, or null for things you don't eat */
function nutrition(p) {
  if (p.aisle === 6) return null;
  const own = String(p.nut || '').split(',').map(x => parseFloat(x)), base = NUT[p.id], v = own.length === 14 && own.every(n => n >= 0) ? own : base?.v; if (!v) return null;
  const each = p.unit === 'ea' ? PIECE[p.id] || 100 : 1, sv = +p.serve > 0 ? +p.serve : base?.sv || (p.unit === 'ea' ? 1 : 100), u = p.unit === 'ea' ? 'g' : p.unit;
  const n = p.size / sv, small = n <= 12.01, amt = sv * each, second = small ? p.size * each : 100;
  const fmt = (x, unit) => unit === 'g' ? (x > 0 && x < .5 ? '<0.5' : x < 10 ? String(+x.toFixed(1)) : Math.round(x).toLocaleString('en')) + 'g' : (x < 10 ? String(+x.toFixed(1)) : Math.round(x).toLocaleString('en')) + unit;
  const row = ([name, i, unit, dv, bold]) => ({ name, bold, cells: [amt, second].map(a => ({ a: fmt(v[i] * a / 100, unit), dv: dv ? Math.round(v[i] * a / 100 / dv * 100) + '%' : '' })) });
  return { sample: !p.nutOk, servings: n >= 1.5 ? 'About ' + Math.round(n).toLocaleString('en') + ' servings per pack' : '1 serving per pack', serving: (+p.serve > 0 && base?.sv !== +p.serve ? '' : base ? base.words + ' ' : '') + (base?.words.includes(' g') || base?.words.includes(' ml') ? '' : '(' + +amt.toFixed(1) + u + ')'), heads: ['Per serving', small ? 'Per pack' : 'Per 100' + u], kcal: [amt, second].map(a => Math.round(v[0] * a / 100).toLocaleString('en')), rows: NUT_ROWS.map(row), mins: NUT_MIN.map(row) };
}

function drawNutrition(g, N, x, y, w) {
  const F = (wt, s) => { g.font = `${wt} ${s}px Outfit, Arial`; }, R = x + w - 26, L = x + 26, c1 = x + w * .5, c2 = x + w * .765, bar = (h, c = '#111') => { g.fillStyle = c; g.fillRect(L, y, R - L, h); y += h; };
  const T = (t, X, al = 'left') => { g.textAlign = al; g.fillText(t, X, y); }, H = 1046; g.fillStyle = '#fff'; g.fillRect(x, y, w, H); const top = y;
  g.fillStyle = '#111'; y += 74; F(700, 74); T('Nutrition facts', L); 
  if (N.sample) { F(600, 25); const t = 'Sample values'; const tw = g.measureText(t).width + 34; g.fillStyle = '#FFCC00'; g.fillRect(R - tw, top + 28, tw, 46); g.fillStyle = '#111'; g.textAlign = 'center'; g.fillText(t, R - tw / 2, top + 60); }
  y += 42; F(400, 30); T(N.servings, L); y += 40; F(600, 31); T('Serving size', L); T(N.serving.trim(), R, 'right'); y += 14; bar(13);
  y += 28; F(600, 23); T(N.heads[0], c2 - 18, 'right'); T(N.heads[1], R, 'right'); y += 62; F(700, 56); T('Calories', L); F(700, 66); T(N.kcal[0], c2 - 18, 'right'); T(N.kcal[1], R, 'right'); y += 16; bar(7);
  const vTop = y; y += 27; F(500, 21); T('% DV*', c2 - 18, 'right'); T('% DV*', R, 'right'); y += 9;
  const line = (r, h, s) => { bar(1.5, '#9a9a9a'); g.fillStyle = '#111'; y += h - 11; F(r.bold ? 600 : 400, s); T(r.name, L + (r.bold ? 0 : r.name === 'Added sugars' ? 48 : 24)); r.cells.forEach((c, i) => { F(400, s); T(c.a, (i ? c2 : c1) + 14); F(600, s); T(c.dv, i ? R : c2 - 18, 'right'); }); y += 11; };
  N.rows.forEach(r => line(r, 45, 29)); const vEnd = y; bar(13); N.mins.forEach(r => line(r, 41, 27)); bar(7); g.fillStyle = '#9a9a9a'; g.fillRect(c1, vTop, 1.5, y - vTop - 7); g.fillRect(c2, vTop, 1.5, y - vTop - 7); g.fillStyle = '#111'; g.fillRect(L, vEnd, R - L, 13);
  y += 33; F(400, 22); T('* % Daily Value, based on 2,000 calories a day.' + (N.sample ? ' Sample figures, not from the pack:' : ''), L); if (N.sample) { y += 28; T('check the label for allergies, diets and health needs.', L); }
}
async function productJpg(p, N, money) {
  await document.fonts.ready; const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1920, g = c.getContext('2d'), a = AISLES[p.aisle - 1];
  g.fillStyle = '#0E3B2E'; g.fillRect(0, 0, W, H); g.fillStyle = a.bold; g.fillRect(0, 0, W, 560);
  const im = await svgImg(p.img || pack(p)), k = Math.min(390 / im.width, 470 / im.height), iw = im.width * k, ih = im.height * k; g.drawImage(im, 255 - iw / 2, 515 - ih, iw, ih);
  g.fillStyle = '#181A18'; g.textAlign = 'left'; g.font = '500 62px Outfit, Arial'; let y = wrap(g, p.name, 490, 118, 540, 66, 4); g.font = '600 84px Outfit, Arial'; y += 32; g.fillText(money(p.price), 490, y); g.font = '400 32px Outfit, Arial'; g.fillText((p.was ? 'Was ' + money(p.was) + '. ' : '') + money(unitPrice(p)) + ' ' + unitName(p), 490, y + 48); g.fillText('Aisle ' + pad2(p.aisle) + ' ' + a.name, 490, y + 92);
  drawNutrition(g, N, 40, 600, 1000); g.drawImage(await svgImg(BAG_DARK), W / 2 - 87, 1686, 174, 195); return c;
}
const nutText = N => N ? `\n\nPer serving: ${N.kcal[0]} calories, fat ${N.rows[0].cells[0].a}, carbs ${N.rows[4].cells[0].a}, sugars ${N.rows[6].cells[0].a}, protein ${N.rows[8].cells[0].a}, sodium ${N.rows[3].cells[0].a}.` + (N.sample ? ' (Sample values, not from the pack. Check the label.)' : '') : '';

/* The same panel on the product page */
const NutPanel = ({ N }) => html`<div className="nut"><div className="nh"><h3>Nutrition facts</h3>${N.sample && html`<span className="chip">Sample values</span>`}</div><p>${N.servings}</p><p className="nsz"><b>Serving size</b><b>${N.serving}</b></p>
  <table><thead><tr><th scope="col"><span className="cal">Calories</span></th>${N.heads.map((h, i) => html`<th key=${h} scope="col" colSpan="2">${h}<span className="cal">${N.kcal[i]}</span></th>`)}</tr></thead><tbody>${[...N.rows, ...N.mins].map((r, k) => html`<tr key=${r.name} className=${k === 9 ? 'thick' : ''}><th scope="row" className=${r.bold ? 'b' : k < 9 ? 'in' : ''}>${r.name}</th>${r.cells.map((c, i) => [html`<td key=${'a' + i}>${c.a}</td>`, html`<td key=${'d' + i} className="dv">${c.dv}</td>`])}</tr>`)}</tbody></table>
  <p className="sm">Right-hand figures are % Daily Value, based on 2,000 calories a day.${N.sample ? ' These are sample figures, not from the pack. Check the label for allergies, diets and health needs.' : ''}</p></div>`;
