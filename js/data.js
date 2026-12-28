/* Catalogue, aisles and recipes. Products, prices and stock come from the store's product database. Edit here, or in Backstage. */
const AISLES = [
  { n: 1, name: 'Staples', note: 'Meal, rice, sugar, oil, pasta, beans', tint: '#E9D9B4', bold: '#EDB13C' },
  { n: 2, name: 'Dairy & Bakery', note: 'Bread, milk, eggs', tint: '#DCE8F2', bold: '#7DBBE0' },
  { n: 3, name: 'Drinks', note: 'Cordials, juice, tea', tint: '#F6D9B8', bold: '#F58A3C' },
  { n: 4, name: 'Pantry & Sauces', note: 'Usavi mix, baked beans, spreads', tint: '#F2CFC0', bold: '#E8674B' },
  { n: 5, name: 'Fresh Produce', note: 'Cabbage, tomatoes, onions, avocados', tint: '#D3E5C6', bold: '#84BF57' },
  { n: 6, name: 'Household & Care', note: 'Laundry, toilet rolls, soap, toothpaste', tint: '#D5E3E6', bold: '#5DB3AE' }
];
const pad2 = n => String(n).padStart(2, '0');

/* id | aisle | name | label on pack | size | unit | price | was | shape | main colour | label colour | group | description | units in stock */
const RAW = `
roller|1|Red Seal Roller Meal 10 kg|Red Seal Roller Meal|10000|g|6.45|6.95|sack|#F7F2E4|#C8372D||Fortified maize roller meal for everyday sadza. Store dry.|42
rice|1|Mahatma White Rice 2 kg|Mahatma White Rice|2000|g|2.65|2.95|bag|#D9202A|#F6CF4A||Long-grain parboiled white rice. Rinse before cooking.|35
wsugar|1|Gold Star White Sugar 2 kg|Gold Star White Sugar|2000|g|2.95|3.10|sack|#25408F|#FFFFFF|sugar|Refined cane sugar. Keep sealed away from moisture.|48
bsugar|1|Huletts Brown Sugar 2 kg|Huletts Brown Sugar|2000|g|2.75|2.95|sack|#C9A36B|#7A1F1F|sugar|Unrefined golden brown sugar. Great for baking and tea.|50
oil|1|Raha Cooking Oil 2 L|Raha Cooking Oil|2000|ml|3.50|3.95|jug|#F0C33C|#1B7A4B||Refined vegetable cooking oil. Cholesterol free.|60
salt|1|Red Seal Fine Salt 1 kg|Red Seal Fine Salt|1000|g|0.45|0.50|bag|#8CC4EE|#25408F||Iodised fine table salt.|90
beans|1|Red Seal Sugar Beans 500 g|Red Seal Sugar Beans|500|g|1.45|1.60|bag|#A34A3C|#F9E8C9||Dried speckled sugar beans. Soak overnight before boiling.|38
spag|1|Ekono Spaghetti 400 g|Ekono Spaghetti|400|g|0.50|0.65|bag|#E9B93A|#C8372D||Durum wheat spaghetti. Boil for 8 to 10 minutes.|72
maca|1|King Choice Macaroni 3 kg|King Choice Macaroni|3000|g|3.80|4.20|sack|#1D3C6E|#C8372D||Elbow macaroni in a bulk family pack.|24
bread|2|Bakers Inn Superior White Bread 700 g|Bakers Inn White Bread|700|g|1.00||loaf|#D99A54|#25408F|bread|Freshly baked white loaf made with fortified wheat flour.|64
lobels|2|Lobels Prime White Bread 700 g|Lobels White Bread|700|g|1.00||loaf|#D99A54|#C8372D|bread|Fresh, soft sliced white bread.|58
milk|2|Dendairy Full Cream Milk 1 L|Dendairy Milk|1000|ml|1.60|1.75|carton|#FFFFFF|#2D7FC1|milk|Long-life full cream cow's milk. Refrigerate after opening.|45
pnpmilk|2|TM PnP UHT Full Cream Milk 1 L|TM PnP UHT Milk|1000|ml|1.50|1.65|carton|#FFFFFF|#1D2F55|milk|Long-life full cream milk in a carton.|52
eggs|2|Irvine's Standard Eggs, tray of 30|Irvine's Eggs|30|ea|5.50|5.90|eggs|#B9A58A|#25408F||Farm-fresh standard brown eggs, tray of 30.|28
mazoe|3|Mazoe Orange Crush 2 L|Mazoe Orange Crush|2000|ml|3.90|4.20|bottle|#F08A1D|#1B7A4B|orange|Concentrated orange cordial. Mix 1 part with 4 parts water.|66
mazoe6|3|Mazoe Orange Crush Case, 6 x 2 L|Mazoe Case|12000|ml|21.51|23.40|roll|#F08A1D|#1B7A4B|orange|Wholesale case of six 2 L bottles. Mix 1 part with 4 parts water.|18
creamsoda|3|Mazoe Cream Soda 2 L|Mazoe Cream Soda|2000|ml|3.00|3.30|bottle|#17803B|#FFFFFF||Sweet vanilla-cream concentrated cordial.|40
tea|3|Tanganda Tagless Tea Bags, 100|Tanganda Tea|100|ea|3.45|3.75|box|#A5182B|#F8E6B0||Zimbabwe-grown black tea, 100 tagless bags.|44
cran|3|Liqui Fruit Cranberry Cooler 1 L|Liqui Fruit Cranberry|1000|ml|2.60|2.85|carton|#A8174A|#FFFFFF||100% fruit juice blend with no preservatives.|32
royco|4|Royco Usavi Mix 75 g|Royco Usavi Mix|75|g|0.55|0.65|tub|#E0701B|#C8372D||Savoury gravy and relish thickener, beef flavour.|110
baked|4|King Choice Baked Beans 410 g|King Choice Baked Beans|410|g|0.95|1.10|tin|#C8372D|#25408F||Haricot beans in rich tomato sauce. Ready to heat.|65
pb|4|Probrands Peanut Butter 375 ml|Probrands Peanut Butter|375|ml|1.95|2.20|jar|#B8793A|#C04A22||Smooth roasted peanut butter, right for dovi. Contains peanuts.|40
mayo|4|Crosse & Blackwell Mayonnaise 750 g|Crosse & Blackwell Mayo|750|g|3.00|3.45|jar|#F3E3B5|#0B6B46||Tangy, creamy salad mayonnaise.|30
cabbage|5|Green Cabbage, 1 head|Green Cabbage|1|ea|1.25|1.40|f-head|#8DBB6A|#5F9147||Crisp, farm-fresh green cabbage.|36
market|5|Tomatoes, Onions and Avocados 1 kg|Market basket|1000|g|2.00|2.40|f-round|#D43A2A|#3E7D34||A mixed market basket of vine tomatoes, red onions and avocados.|40
colgate|6|Colgate Dental Cream Original 100 ml|Colgate Toothpaste|100|ml|1.00|1.15|block|#D9202A|#FFFFFF||Fluoride toothpaste for cavity protection.|80
laundry|6|Brite Lite Laundry Bar 1 kg|Brite Lite Laundry Bar|1000|g|1.35|1.50|box|#4FA83D|#2459A8||All-purpose laundry washing bar.|55
loo|6|Coral Soft 2-Ply Toilet Rolls, 18|Coral Soft Rolls|18|ea|9.79|10.99|roll|#EAF1F6|#2F73A8||Soft two-ply rolls in a family pack of 18.|22
dettol|6|Dettol Bath Soap 175 g|Dettol Soap|175|g|1.00|1.15|block|#1B7A4B|#FFFFFF||Antibacterial bath soap bar.|70
`;
const BASE_PRODUCTS = RAW.trim().split('\n').map(l => {
  const [id, aisle, name, label, size, unit, price, was, shape, c1, c2, group, blurb, qty] = l.split('|');
  return { id, aisle: +aisle, name, label, size: +size, unit, price: +price, was: was ? +was : 0, shape, c1, c2, group: group || id, blurb, qty: +qty, stock: true, img: 'assets/pack/' + id + '.webp', cut: true };
});

/* Ingredient amounts are for 4 people, in the unit the product is sold in (g, ml, each). */
const BASE_RECIPES = [
  { id: 'sadza', name: 'Sadza ne nyama', place: 'Zimbabwe', mins: 90, veg: false, also: 'Stewing beef, 800 g',
    blurb: 'Slow beef stew with cabbage and smooth white sadza. Beef is not on our shelves yet.',
    ing: { roller: 500, market: 500, cabbage: .5, oil: 60, royco: 40, salt: 10 },
    art: [['mound', 34, 44, 21, '#FBF6E8'], ['chunks', 66, 42, 21, '#7A3B22', '#5A2614'], ['leaf', 52, 72, 17, '#6FA64A', '#A9CF7F']],
    steps: ['Brown the beef in oil in a heavy pot, in batches, then set aside.', 'Fry half the onions until golden, add the tomatoes and cook down to a thick base.', 'Return the beef, cover with water and simmer for about 75 minutes until tender.', 'Mix the usavi mix with a little cold water, stir it in and simmer until the gravy thickens.', 'Shred the cabbage and cook it quickly with the rest of the onion and some salt.', 'Stir a quarter of the meal into cold water, bring to a bubbling porridge, cover for 10 minutes, then work in the rest of the meal until firm. Serve with the avocado.'] },
  { id: 'dovi', name: 'Cabbage in dovi', place: 'Zimbabwe', mins: 40, veg: true, vegan: true,
    blurb: 'Cabbage and tomato simmered in a peanut butter sauce, with rice.',
    ing: { cabbage: 1, pb: 120, market: 400, rice: 400, oil: 30, salt: 5 },
    art: [['grain', 32, 48, 21, '#FFFDF5', '#E8DFC6'], ['mound', 65, 50, 24, '#C98A48', '#8DBB6A'], ['leaf', 65, 50, 18, '#8DBB6A', '#C5DDA0']],
    steps: ['Boil the rice in salted water until tender.', 'Soften the onion in oil, add the chopped tomatoes and cook down.', 'Add the shredded cabbage and cook for 5 minutes.', 'Loosen the peanut butter with a cup of hot water, stir it in and simmer gently for 10 minutes, stirring so it does not catch.', 'Season and serve over the rice, with the avocado on the side.'] },
  { id: 'nyemba', name: 'Sugar bean stew and sadza', place: 'Zimbabwe', mins: 120, veg: true, vegan: true,
    blurb: 'Creamy sugar beans in tomato and onion, with sadza.',
    ing: { beans: 400, market: 500, roller: 500, oil: 45, salt: 8 },
    art: [['mound', 34, 46, 22, '#FBF6E8'], ['mound', 66, 52, 23, '#A9482C', '#7E2F1E'], ['rounds', 66, 52, 20, '#8E3F32', '#D9A58E'], ['leaf', 66, 40, 5, '#3F8E3C', '#64A84E']],
    steps: ['Soak the beans overnight, then drain and rinse.', 'Cover with fresh water and boil hard for 10 minutes.', 'Lower the heat and simmer for about 90 minutes until soft, topping up with water.', 'Fry the onions in oil, add the tomatoes and cook down, then stir into the beans with the salt.', 'Cook the sadza: porridge first, then work in the rest of the meal until firm. Serve with the avocado.'] },
  { id: 'spagh', name: 'Spaghetti in fresh tomato sauce', place: 'Weeknight', mins: 30, veg: true, vegan: true,
    blurb: 'A quick pan sauce of vine tomatoes and red onion.',
    ing: { spag: 400, market: 800, oil: 45, salt: 8, wsugar: 5 },
    art: [['grain', 50, 50, 32, '#F2D27A', '#E2B64E'], ['mound', 50, 48, 18, '#D43A2A', '#A8201A'], ['leaf', 52, 44, 6, '#3F8E3C', '#64A84E']],
    steps: ['Slice the onions and soften them slowly in the oil.', 'Add the chopped tomatoes, salt and sugar and simmer for 15 minutes until thick.', 'Boil the spaghetti in salted water for 8 to 10 minutes.', 'Toss the pasta in the sauce with a splash of its water. Top with sliced avocado.'] },
  { id: 'macsalad', name: 'Creamy macaroni salad', place: 'Southern Africa', mins: 25, veg: true,
    blurb: 'Macaroni in mayonnaise with egg, tomato and onion, for sharing.',
    ing: { maca: 400, mayo: 200, eggs: 4, market: 300, salt: 5 },
    art: [['grain', 50, 50, 33, '#F6E3A8', '#EBCB74'], ['rounds', 50, 50, 22, '#FFFDF5', '#F2B632'], ['chunks', 50, 50, 14, '#D43A2A', '#F0DFAE']],
    steps: ['Boil the macaroni in salted water until just tender, then rinse in cold water and drain well.', 'Boil the eggs for 10 minutes, cool, peel and chop.', 'Dice the tomatoes and finely chop the onion.', 'Fold everything through the mayonnaise with the salt. Keep it in the fridge until you serve it.'] },
  { id: 'eggrice', name: 'Egg fried rice with cabbage', place: 'Weeknight', mins: 30, veg: true,
    blurb: 'Fast, filling and good for using up cold rice.',
    ing: { rice: 400, eggs: 4, cabbage: .5, market: 250, oil: 45, salt: 5 },
    art: [['grain', 50, 50, 33, '#FFFDF5', '#EAD9A8'], ['chunks', 50, 50, 20, '#F2C23A', '#F3EBD2'], ['leaf', 50, 52, 20, '#8DBB6A', '#5F9147']],
    steps: ['Boil the rice, spread it out and cool it quickly.', 'Scramble the eggs in a little oil until set and lift them out.', 'Fry the onion and shredded cabbage on high heat for 4 minutes.', 'Add the rice and chopped tomato and toss until piping hot.', 'Stir the egg back in and season.'] },
  { id: 'toast', name: 'Beans and eggs on toast', place: 'Breakfast', mins: 15, veg: true,
    blurb: 'Two tins, a few eggs and a loaf. Breakfast is done.',
    ing: { baked: 820, bread: 280, eggs: 4, oil: 20 },
    art: [['chunks', 36, 52, 21, '#D99A54', '#C07F3C'], ['mound', 62, 46, 22, '#D8622B', '#F0A43A'], ['mound', 52, 68, 13, '#FFFDF5'], ['mound', 52, 68, 6, '#F2B632']],
    steps: ['Warm the beans gently in a pan.', 'Toast the bread.', 'Fry the eggs in the oil until the whites are set.', 'Spoon the beans over the toast and top with an egg.'] },
  { id: 'eggy', name: 'Brown sugar French toast', place: 'Breakfast', mins: 15, veg: true,
    blurb: 'Golden slices with a crisp sugar edge. Best with a pot of tea.',
    ing: { bread: 280, eggs: 4, milk: 200, bsugar: 30, oil: 45 },
    art: [['chunks', 50, 50, 31, '#D99A3E', '#E9BE72'], ['rounds', 50, 50, 10, '#7A4A1E', '#B9782F']],
    steps: ['Beat the eggs with the milk.', 'Soak each slice of bread for a few seconds a side.', 'Fry in hot oil for 2 to 3 minutes a side until golden and cooked through.', 'Sprinkle with brown sugar while hot so it melts.'] }
];
const BASE_SETTINGS = { rate: 26.3563, rateDate: '24 Dec 2026', whatsapp: '', delivery: 3.5, pointsPer: 1, pointsWorth: 0.01, heroVideo: '', heroPoster: 'assets/01_Hero_Aisle_Explorer.jpg' };

/* Featured products: stage colour, crumb colour, crumb shape and the big title */
const FEATURED = {"maca": {"tone": "#D77A17", "crumb": "#FFE08A", "kind": "chunk", "title": "Macaroni"}, "milk": {"tone": "#1F66A6", "crumb": "#EAF5FF", "kind": "drop", "title": "Full cream"}, "roller": {"tone": "#A3161F", "crumb": "#F7E3B4", "kind": "flake", "title": "Roller meal"}, "cabbage": {"tone": "#4B7A18", "crumb": "#D6F0A8", "kind": "leaf", "title": "Cabbage"}, "eggs": {"tone": "#17324F", "crumb": "#E9A46A", "kind": "nut", "title": "Farm eggs"}, "creamsoda": {"tone": "#E4570F", "crumb": "#C9F0B4", "kind": "drop", "title": "Cream Soda"}, "oil": {"tone": "#1B4F9C", "crumb": "#FFD84A", "kind": "drop", "title": "Cooking oil"}, "pb": {"tone": "#B3121D", "crumb": "#E9B56A", "kind": "nut", "title": "Peanut butter"}, "tea": {"tone": "#12663B", "crumb": "#A9DB7D", "kind": "leaf", "title": "Black tea"}, "bread": {"tone": "#B86410", "crumb": "#FFE3B0", "kind": "chunk", "title": "Fresh bread"}, "cran": {"tone": "#4A2A86", "crumb": "#F0608F", "kind": "nut", "title": "Cranberry"}, "rice": {"tone": "#0E6E73", "crumb": "#FFF3D6", "kind": "flake", "title": "White rice"}, "baked": {"tone": "#6A3413", "crumb": "#F0A04A", "kind": "nut", "title": "Baked beans"}, "loo": {"tone": "#B83A73", "crumb": "#FFD9E8", "kind": "flake", "title": "Soft rolls"}, "mazoe": {"tone": "#0C7C43", "crumb": "#FFB03A", "kind": "drop", "title": "Orange Crush"}, "wsugar": {"tone": "#8F4A0C", "crumb": "#FFFFFF", "kind": "chunk", "title": "White sugar"}, "royco": {"tone": "#5B1F7A", "crumb": "#FFC04A", "kind": "chunk", "title": "Usavi mix"}, "market": {"tone": "#A8401C", "crumb": "#C8E88A", "kind": "leaf", "title": "Fresh veg"}, "mayo": {"tone": "#0B679B", "crumb": "#FFF6D8", "kind": "drop", "title": "Mayo"}};
BASE_PRODUCTS.forEach(p => { const f = FEATURED[p.id]; p.featured = !!f; p.tone = f ? f.tone : '#0E3B2E'; });

/* Made-up in-store barcodes (the 20 range is for a shop's own use). Put the maker's number in Backstage, or let the first scan learn it. */
BASE_PRODUCTS.forEach((p, i) => { const d = '2000000' + (10001 + i); p.barcode = d + (10 - [...d].reduce((t, c, k) => t + +c * (k % 2 ? 3 : 1), 0) % 10) % 10; });

/* Suburbs with rough centre points, used only to sort shoppers by distance */
const AREAS = [['avondale', 'Avondale', 'Harare', -17.80, 31.035], ['borrowdale', 'Borrowdale', 'Harare', -17.755, 31.09], ['cbd', 'City centre', 'Harare', -17.83, 31.05], ['greendale', 'Greendale', 'Harare', -17.815, 31.125], ['highlands', 'Highlands', 'Harare', -17.80, 31.10], ['mbare', 'Mbare', 'Harare', -17.86, 31.035], ['mtpleasant', 'Mount Pleasant', 'Harare', -17.765, 31.05], ['bcentre', 'City centre', 'Bulawayo', -20.155, 28.58], ['hillside', 'Hillside', 'Bulawayo', -20.19, 28.60], ['nkulumane', 'Nkulumane', 'Bulawayo', -20.18, 28.51], ['chinotimba', 'Chinotimba', 'Victoria Falls', -17.94, 25.82], ['vfcentre', 'Town centre', 'Victoria Falls', -17.93, 25.835]].map(([id, name, city, lat, lng]) => ({ id, name, city, lat, lng }));
/* Sample people. Edit, add or switch them off duty in Backstage. */
const BASE_PEOPLE = [
  ['rudo', 'shopper', 'Rudo Sample', 'avondale', 3, 'Checks every date and picks firm tomatoes.', '#E8674B'], ['tawanda', 'shopper', 'Tawanda Sample', 'mtpleasant', 2.5, 'Quick with big monthly shops.', '#1F66A6'], ['chipo', 'shopper', 'Chipo Sample', 'highlands', 3, 'Good at finding swaps.', '#4A2A86'], ['farai', 'shopper', 'Farai Sample', 'mbare', 2, 'Knows his fresh produce.', '#12663B'],
  ['nomsa', 'shopper', 'Nomsa Sample', 'hillside', 2.5, 'Careful with eggs and bread.', '#B3121D'], ['sipho', 'shopper', 'Sipho Sample', 'bcentre', 2, 'In and out in half an hour.', '#1F66A6'], ['thembi', 'shopper', 'Thembi Sample', 'chinotimba', 2, 'Packs heavy things at the bottom.', '#E8674B'], ['lovemore', 'shopper', 'Lovemore Sample', 'vfcentre', 2.5, 'Happy to call if unsure.', '#12663B'],
  ['tendai', 'rider', 'Tendai Sample', 'cbd', 0, 'Motorbike with a delivery box', '#17324F'], ['kuda', 'rider', 'Kuda Sample', 'avondale', 0, 'Small car, good for big orders', '#C2410C'], ['mandla', 'rider', 'Mandla Sample', 'bcentre', 0, 'Motorbike with a delivery box', '#17324F'], ['blessing', 'rider', 'Blessing Sample', 'vfcentre', 0, 'Bicycle with a cooler bag', '#4A2A86']
].map(([id, role, name, area, fee, about, tone]) => ({ id, role, name, area, fee, about, tone, img: '', on: true }));
