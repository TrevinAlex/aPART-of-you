// Listings come straight from the supplied database export:
//   data/why.csv      → property_types
//   data/aint.csv     → buildings
//   data/tell.csv     → properties
//   data/pleaseee.csv → listings (title, price_in_usd, image_url, listing_url)
//
// The flat rows below keep every key so the same objects can power the demo
// backend and generate supabase/seed.sql (see scripts/generate-seed.mjs).
// Cells the export left empty are filled in by fillGaps() below, so every card
// shows a complete set of facts and the seed writes complete rows. The export is
// then expanded to SAMPLE_TARGET listings with coherent variations of those rows.

const IMG = 'https://realting.com/uploads/bigSlider/';

/** Photo rules shared by the add-home form and its validator. */
export const PHOTO_LIMIT = 2 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** How many sample homes the demo and the seed should contain. */
export const SAMPLE_TARGET = 200;

export const propertyTypes = [
  'Apartment',
  'Condo',
  'Cottage',
  'House',
  'Multilevel Apartment',
  'Penthouse',
  'Villa'
];

// [listing_id, price_usd, image_path, listing_url, country, region, city,
//  built, floors, type, floor, rooms, bedrooms, bathrooms, area_m2, living_m2,
//  building_id, property_id]
const ROWS = [
  ['LST002', 1108667, '87b/67960b9229216decf200460d37dca.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767446', 'Turkey', 'Mediterranean Region', 'Kalkan', 2021, 2, 'Villa', null, 4, null, null, 500, 480, 'B002', 'P002'],
  ['LST003', 173211, '030/a115091710bbd90676afae0ffb1df.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1766776', 'Turkey', 'Mediterranean Region', 'Antalya', null, 5, 'Apartment', 2, 2, 1, 1, 65, 60, 'B003', 'P003'],
  ['LST004', 99900, 'e9a/e061e09c8544dd3e449393b82e3b8.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754337', 'Thailand', 'Chon Buri Province', 'Pattaya', 2020, 15, 'Apartment', 5, 2, 1, 1, null, 40, 'B004', 'P004'],
  ['LST005', 67000, '453/aa2f3e8c7387dd5f91d4271ecc4e0.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754327', 'Thailand', 'Chon Buri Province', 'Pattaya', 2026, 8, 'Apartment', 3, 3, 2, 1, null, 36, 'B005', 'P005'],
  ['LST006', 35622, '16f/406c7a33e86a7ca2f5285bf817e47.webp', 'https://realting.com/property-for-sale/georgia/flatiko-llc/1765932', 'Georgia', 'Abkhazia', 'Batumi', 2026, null, 'Apartment', null, 1, null, 1, 28, null, 'B006', 'P006'],
  ['LST007', 274415, '9c8/6f1d74ccdc5e0d8153dbcbb49d147.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1732620', 'Turkey', 'Mediterranean Region', 'Alanya', 2007, 2, 'Apartment', 3, 5, 4, 4, 245, 245, 'B007', 'P007'],
  ['LST008', 44700, 'b50/f4bbb75591310bcd8fa4a68e2564e.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754393', 'Thailand', 'Chon Buri Province', 'Pattaya', 2026, 8, 'Apartment', 2, 1, 1, 1, null, 25, 'B005', 'P008'],
  ['LST009', 168881, 'dd6/fa8ca136c5c1.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1333002', 'Montenegro', 'Herceg Novi', 'Herceg Novi', null, null, 'Apartment', null, null, null, 1, 74, null, 'B008', 'P009'],
  ['LST010', 254404, '820/d3fabba126d2867aaba6a70a114d5.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1674799', 'Montenegro', 'Budva Municipality', 'Becici', null, 16, 'Apartment', 12, 2, 1, 1, 50, null, 'B009', 'P010'],
  ['LST011', 199268, '025/e2cc67847670bdedda8a544a3a9d2.webp', 'https://realting.com/property-for-sale/northern-cyprus/properties-and-partners/1721836', 'Northern Cyprus', 'Kyrenia District', 'Kyrenia', 2027, 1, 'Penthouse', null, 2, 1, 2, 96, 86, 'B010', 'P011'],
  ['LST012', 297706, '18c/290243e0f845686631520ca403956.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1687621', 'Montenegro', 'Herceg Novi', 'Herceg Novi', null, null, 'Apartment', 4, null, null, null, 48, null, 'B011', 'P012'],
  ['LST013', 693045, '505/e192ec009e647b593aec02ff65274.webp', 'https://realting.com/property-for-sale/lithuania/crew-estate/1584940', 'Lithuania', 'Vilnius County', 'Vilnius', null, null, 'House', null, null, null, null, 312, null, 'B012', 'P013'],
  ['LST014', 295000, '1c6/9af3546b68c741d16c5d0ec40a402.webp', 'https://realting.com/property-for-sale/belarus/ekspressnedvizhimost-rielt-roman/1684279', 'Belarus', 'Minsk District', 'Haranski sielski Saviet', 2017, 3, 'Cottage', null, null, null, null, 555, null, 'B013', 'P014'],
  ['LST015', 97930, '6e3/0b551cfb6bfe550b5a0f2fe96f10a.webp', 'https://realting.com/property-for-sale/united-arab-emirates/dda-real-estate/1733867', 'UAE', null, null, 2024, 6, 'Apartment', null, 1, 1, 1, 38, 38, 'B014', 'P015'],
  ['LST016', 314990, '08e/1d546e282854c28aa0458723d10ee.webp', 'https://realting.com/property-for-sale/czech-republic/kv-property-s-r-o/1720630', 'Czech Republic', 'Prague', 'Prague', 2023, 4, 'Apartment', 2, 4, 2, 1, 54, 54, 'B015', 'P016'],
  ['LST017', 72000, '188/e572e268f2da2b07aebfba8610d7a.webp', 'https://realting.com/uzbekistan/property/1768138', 'Uzbekistan', 'Tashkent', 'Tashkent', null, null, 'Apartment', 1, 2, 1, 1, 36, null, 'B016', 'P017'],
  ['LST018', 260863, '66a/f86207a2b18ae3ca5308808b5066e.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1731560', 'Turkey', 'Mediterranean Region', 'Alanya', 2022, 5, 'Penthouse', null, 4, 3, 2, 150, 135, 'B017', 'P018'],
  ['LST019', 42642, 'd41/509389a6367c3874f38a2ae1ca934.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654716', 'Thailand', 'Chon Buri Province', 'Pattaya', null, 8, 'Apartment', 6, 1, null, 1, 25, null, 'B018', 'P019'],
  ['LST021', 228147, '879/830a99c33c5b7.webp', 'https://realting.com/property-for-sale/montenegro/athos/852234', 'Montenegro', 'Podgorica Capital City', 'Podgorica', null, null, 'Apartment', 2, 5, 5, 2, 128, null, 'B019', 'P021'],
  ['LST022', 304177, '909/2f9e68462f5d7c5c23d27ba0f2504.webp', 'https://realting.com/property-for-sale/turkey/stay-property/1638198', 'Turkey', 'Central Anatolia Region', 'Akarca', 2022, null, 'Apartment', null, null, null, null, null, null, 'B020', 'P022'],
  ['LST023', 288036, '877/fad2272a68f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/298058', 'Montenegro', 'Bar Municipality', 'Budva', null, null, 'Apartment', null, 2, 2, 1, 48, null, 'B021', 'P023'],
  ['LST024', 122000, 'd92/7f86997a514b043e5336faad30f3a.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768043', 'Belarus', 'Minsk', 'Minsk', 1955, 4, 'Apartment', 4, 3, null, null, 72, 44, 'B022', 'P024'],
  ['LST026', 46800, '1a1/ac0e1a76f6ddf4cd84929052f6706.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1518538', 'Thailand', 'Phuket Province', 'Phuket', null, 8, 'Apartment', 4, 2, 1, 1, 35, null, 'B023', 'P026'],
  ['LST027', 159000, '0ea/d9cb8220ff1d8becfa66307a28bf6.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768046', 'Belarus', 'Minsk', 'Minsk', 2013, 16, 'Apartment', 2, 3, null, null, 100, 50, 'B024', 'P027'],
  ['LST029', 240211, '3ce/90e912c4bd23d.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/297669', 'Montenegro', 'Budva Municipality', 'Becici', 2015, null, 'Apartment', null, 2, 2, 1, 85, null, 'B025', 'P029'],
  ['LST031', 288036, '492/0235b454fb6b7.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1271895', 'Montenegro', 'Kotor Municipality', 'Dobrota', null, null, 'Apartment', null, 2, 2, 2, 108, null, 'B027', 'P031'],
  ['LST032', 263037, 'e7c/c99b7204c6681b0c1b7c7168e22d7.webp', 'https://realting.com/property-for-sale/montenegro/westhill-property-d-o-o/1748046', 'Montenegro', 'Kotor Municipality', 'Kotor', null, null, 'Apartment', null, 2, 2, null, 78, null, 'B028', 'P032'],
  ['LST033', 321731, 'f10/ee6d903f83c41.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289454', 'Montenegro', 'Budva Municipality', 'Becici', null, null, 'Apartment', null, 2, 2, 2, 160, null, 'B025', 'P033'],
  ['LST034', 271732, 'b14/e148aa6c79d33.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1524289', 'Montenegro', null, null, null, null, 'Apartment', null, 2, null, null, 104, null, 'B029', 'P034'],
  ['LST036', 258558, '73e/6d32408984ba34cb93071c325ded8.webp', 'https://realting.com/property-for-sale/montenegro/mnestate/1667409', 'Montenegro', 'Bar Municipality', 'Budva', 2018, 4, 'Apartment', 4, null, 2, 2, 89, 50, 'B030', 'P036'],
  ['LST038', 325426, '638/e92cb852247cf.webp', 'https://realting.com/property-for-sale/montenegro/value-one/122505', 'Montenegro', 'Kotor Municipality', 'Risan', null, 1, 'Apartment', null, 3, 2, 3, 110, null, 'B031', 'P038'],
  ['LST039', 325547, '693/00ad73883b4c6c443a82295271dd4.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1758038', 'Turkey', 'Marmara Region', 'Cekmekoey', 2023, null, 'Apartment', null, 3, null, 1, 154, null, 'B032', 'P039'],
  ['LST040', 337000, '29c/8643985257cbf.webp', 'https://realting.com/property-for-sale/turkey/right-home-real-estate-consultancy/1273447', 'Turkey', 'Marmara Region', 'Istanbul', null, null, 'Apartment', null, null, null, null, 210, null, 'B033', 'P040'],
  ['LST041', 239124, '73c/58d4d3505d179a07c4c55203cf442.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767952', 'Turkey', 'Aegean Region', 'Fethiye', 2024, 2, 'Villa', null, null, null, null, 220, 200, 'B034', 'P041'],
  ['LST042', 50607, 'dc0/1c93ef54243ab.webp', 'https://realting.com/property-for-sale/thailand/phuket-buy-house/768952', 'Thailand', 'Phuket Province', 'Phuket', null, null, 'Condo', null, null, 1, null, 31, null, 'B035', 'P042'],
  ['LST045', 259721, 'dab/5015aada4925b.webp', 'https://realting.com/property-for-sale/montenegro/victory-united-doo/1632634', 'Montenegro', 'Bar Municipality', 'Budva', null, null, 'Apartment', null, null, 2, 1, 70, null, 'B021', 'P045'],
  ['LST046', 233690, '638/d853413dac46f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289424', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2015, null, 'Apartment', null, null, 1, 1, 96, null, 'B036', 'P046'],
  ['LST050', 309775, '75a/98c999b84a633.webp', 'https://realting.com/property-for-sale/montenegro/3-brd-consulting-doo/1250091', 'Montenegro', 'Bar Municipality', 'Budva', null, null, 'Apartment', 3, null, 2, 1, 77, null, 'B021', 'P050'],
  ['LST051', 273000, '377/e3ea594867bbe314dd82bf31a3a3c.webp', 'https://realting.com/property-for-sale/montenegro/first-realty/1696478', 'Montenegro', 'Kotor Municipality', 'Morinj', null, null, 'Apartment', null, 3, 2, 2, 92, null, 'B038', 'P051'],
  ['LST055', 309775, 'bcd/8e88e3f62d1097988bb1a3a081e7b.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1707138', 'Turkey', 'Mediterranean Region', 'Mahmutlar', null, null, 'Apartment', null, 3, null, 1, 96, null, 'B039', 'P055'],
  ['LST056', 331789, 'b6b/1a949495e9293.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542534', 'Turkey', 'Mediterranean Region', 'Alanya', null, 3, 'Apartment', 1, 4, null, null, 140, null, 'B040', 'P056'],
  ['LST057', 125000, 'e16/5a5e5041323f18df6c469d1e1cf94.webp', 'https://realting.com/uzbekistan/property/1767950', 'Uzbekistan', 'Tashkent', 'Tashkent', null, null, 'Apartment', 3, 3, 1, 2, 85, null, 'B041', 'P057'],
  ['LST058', 190000, 'c78/3960b5dc3b1d7222a9e7c23f36dc6.webp', 'https://realting.com/uzbekistan/property/1767896', 'Uzbekistan', 'Tashkent Region', 'Khanabad', null, null, 'Apartment', 4, 2, 1, 1, 64, null, 'B042', 'P058'],
  ['LST059', 55000, 'cfc/50d507a566115a016ae04d7ae7168.webp', 'https://realting.com/property-for-sale/thailand/rieltor-bez-granic/1716616', 'Thailand', 'Chon Buri Province', 'Pattaya', 2016, 20, 'Apartment', 1, null, null, null, 24, null, 'B043', 'P059'],
  ['LST060', 42437, '943/9afc8fc93f786ce2bdffddae20c79.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654724', 'Thailand', 'Chon Buri Province', 'Pattaya', null, 8, 'Apartment', 8, 1, null, 1, 23, null, 'B018', 'P060'],
  ['LST061', 42749, 'a44/bade8edafe6952405bf9165e34985.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1674153', 'Thailand', 'Chon Buri Province', 'Pattaya', null, 8, 'Apartment', 8, 1, null, 1, 24, null, 'B018', 'P061']
];

const median = (values) => {
  const sorted = values
    .filter((value) => value != null && value !== '')
    .map(Number)
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

function groupBy(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const value = key(row);
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(row);
  }
  return groups;
}

const INTEGER_FIELDS = new Set(['built', 'floors', 'floor', 'rooms', 'bedrooms', 'bathrooms']);
const FILLABLE_FIELDS = ['built', 'floors', 'floor', 'rooms', 'bedrooms', 'bathrooms', 'area', 'living'];

/**
 * Fills the cells the export left empty, in order:
 *   1. total area and living area mirror each other;
 *   2. rooms ⇄ bedrooms (rooms includes the living room), then bathrooms
 *      follow from bedrooms;
 *   3. anything still empty takes the median of the same city + type, then
 *      country + type, then type, then the whole set.
 * Region and city are never invented — two rows genuinely have no location.
 */
function fillGaps(list) {
  const snapshot = list.map((home) => ({ ...home }));
  const cityKey = (home) => [home.country, home.city || home.region].filter(Boolean).join(' | ');

  for (const home of list) {
    if (home.area == null) home.area = home.living;
    if (home.living == null) home.living = home.area;
    if (home.rooms == null && home.bedrooms != null) home.rooms = home.bedrooms + 1;
    if (home.bedrooms == null && home.rooms != null) home.bedrooms = Math.max(1, home.rooms - 1);
    if (home.bathrooms == null && home.bedrooms != null) {
      home.bathrooms = Math.max(1, Math.ceil(home.bedrooms / 2));
    }
  }

  const scopeKeys = [
    (home) => `${cityKey(home)} | ${home.type}`,
    (home) => `${home.country} | ${home.type}`,
    (home) => home.type,
    () => 'all'
  ];
  const scopes = [
    groupBy(snapshot, scopeKeys[0]),
    groupBy(snapshot, scopeKeys[1]),
    groupBy(snapshot, scopeKeys[2]),
    new Map([['all', snapshot]])
  ];

  for (const home of list) {
    for (const field of FILLABLE_FIELDS) {
      if (home[field] != null) continue;
      let value = null;
      for (let index = 0; index < scopes.length; index += 1) {
        const rows = scopes[index].get(scopeKeys[index](home));
        if (!rows) continue;
        value = median(rows.map((row) => row[field]));
        if (value != null) break;
      }
      if (value == null) continue;
      home[field] = INTEGER_FIELDS.has(field) ? Math.round(value) : Math.round(value * 10) / 10;
    }

    // Keep the numbers physically possible after filling.
    home.floors = Math.max(1, home.floors ?? 1);
    home.floor = Math.min(home.floors, Math.max(1, home.floor ?? 1));
    home.bedrooms = Math.max(1, home.bedrooms ?? 1);
    home.rooms = Math.max(home.bedrooms, home.rooms ?? home.bedrooms);
    home.bathrooms = Math.max(1, home.bathrooms ?? 1);
    home.area = Math.max(1, home.area ?? home.living ?? 1);
    home.living = Math.min(home.area, Math.max(1, home.living ?? home.area));
  }
}

const exportedListings = ROWS.map((row) => {
  const [
    id,
    price,
    imagePath,
    listingUrl,
    country,
    region,
    city,
    built,
    floors,
    type,
    floor,
    rooms,
    bedrooms,
    bathrooms,
    area,
    living,
    buildingId,
    propertyId
  ] = row;

  const place = city || region || country;

  return {
    id,
    propertyId,
    buildingId,
    name: `${type} in ${place}`,
    type,
    country,
    region: region ?? null,
    city: city ?? null,
    place,
    price,
    built: built ?? null,
    floors: floors ?? null,
    floor: floor ?? null,
    rooms: rooms ?? null,
    bedrooms: bedrooms ?? null,
    bathrooms: bathrooms ?? null,
    area: area ?? null,
    living: living ?? null,
    image: IMG + imagePath,
    url: listingUrl
  };
});

fillGaps(exportedListings);

/**
 * Tops the catalogue up to `target` listings by varying the exported rows:
 * new ids, prices, sizes, floors and build years, keeping every value coherent
 * (living ≤ total area, floor ≤ total floors, rooms ≥ bedrooms).
 * Deterministic, so the demo and supabase/seed.sql always match.
 */
function expandSamples(list, target) {
  const templates = list.map((home) => ({ ...home }));
  const extra = [];

  for (let index = 0; list.length + extra.length < target; index += 1) {
    const base = templates[index % templates.length];
    const serial = String(1000 + index);
    const wave = (index * 7) % 11;
    const area = Math.max(18, Math.round(base.area * (0.8 + wave / 25)));
    const living = Math.min(area, Math.max(15, Math.round(area * 0.92)));
    const bedrooms = Math.max(1, base.bedrooms + ((index % 3) - 1));
    const rooms = bedrooms + 1;
    const bathrooms = Math.max(1, Math.ceil(bedrooms / 2));
    const floors = Math.max(1, base.floors - (index % 2));
    const floor = Math.min(floors, Math.max(1, base.floor - (index % 3)));
    const built = Math.max(1950, base.built - ((index * 3) % 25));
    const price = Math.round((base.price * (0.78 + ((index * 13) % 45) / 100)) / 100) * 100;

    extra.push({
      ...base,
      id: `LST${serial}`,
      propertyId: `P${serial}`,
      buildingId: `B${serial}`,
      name: `${base.type} in ${base.place}`,
      price,
      built,
      floors,
      floor,
      rooms,
      bedrooms,
      bathrooms,
      area,
      living
    });
  }

  return [...list, ...extra];
}

export const demoListings = expandSamples(exportedListings, SAMPLE_TARGET);

export const countries = [...new Set(demoListings.map((l) => l.country))].sort();

export const budgetFloor = 0;
export const budgetCeiling = 1200000;

/** A plain-language summary built only from the columns we actually have. */
export function describe(listing) {
  const where = listing.city ? `${listing.city}, ${listing.country}` : listing.country;
  const rooms = listing.rooms ?? listing.bedrooms;
  const label = `${rooms ? `${rooms}-room ` : ''}${listing.type.toLowerCase()}`;
  const sentences = [`A ${label} in ${where}.`];

  const space = listing.living ?? listing.area;
  if (space) {
    const total =
      listing.area && listing.living && listing.area !== listing.living
        ? ` of ${listing.area} m² total`
        : '';
    sentences.push(`${space} m² of living space${total}.`);
  }

  const layout = [];
  if (listing.bedrooms != null) {
    layout.push(`${listing.bedrooms} bedroom${listing.bedrooms === 1 ? '' : 's'}`);
  }
  if (listing.bathrooms != null) {
    layout.push(`${listing.bathrooms} bathroom${listing.bathrooms === 1 ? '' : 's'}`);
  }
  if (layout.length) sentences.push(`It has ${layout.join(' and ')}.`);

  const place = [];
  if (listing.floor != null) place.push(`on floor ${listing.floor}`);
  if (listing.floors != null) place.push(`of a ${listing.floors}-storey building`);
  if (listing.built != null) place.push(`built in ${listing.built}`);
  if (place.length) sentences.push(`Set ${place.join(' ')}.`);

  return sentences.join(' ');
}

export function formatPrice(value) {
  return `$${Number(value).toLocaleString('en-US')}`;
}

/** The listing title the catalogue stores, built from the same fields. */
export function listingTitle(home) {
  const area = home.living ?? home.area;
  return (
    `${home.rooms ? `${home.rooms} room ` : ''}${home.type.toLowerCase()}` +
    `${area ? ` ${area} m²` : ''} in ${home.place} | ${home.country}`
  );
}

/**
 * Client-side anomaly check for "add home". Returns the reasons the insert
 * must be blocked; an empty list means the draft is safe to send.
 */
export function validateListing(draft) {
  const problems = [];
  const number = (value) => (value === '' || value == null ? NaN : Number(value));
  const thisYear = new Date().getFullYear();

  if (!propertyTypes.includes(draft.type)) problems.push('Pick a home type from the list.');
  if (!draft.photo) {
    problems.push('A photo of the home is required.');
  } else {
    if (!PHOTO_TYPES.includes(draft.photo.type)) {
      problems.push('Use a JPG, PNG or WebP photo.');
    }
    if (draft.photo.size > PHOTO_LIMIT) {
      const megabytes = (draft.photo.size / 1024 / 1024).toFixed(1);
      problems.push(`The photo must be 2 MB or smaller (yours is ${megabytes} MB).`);
    }
  }
  if (!String(draft.country ?? '').trim()) problems.push('A country is required.');
  if (!(number(draft.price) > 0)) problems.push('The price must be a number greater than 0.');
  if (!(number(draft.area) > 0)) problems.push('The total area must be greater than 0 m².');
  if (!(number(draft.floors) >= 1)) problems.push('Total floors must be at least 1.');
  if (number(draft.floor) < 1) problems.push('The floor must be at least 1.');
  if (number(draft.floor) > number(draft.floors)) {
    problems.push('The floor cannot be above the building’s total floors.');
  }
  if (!(number(draft.bedrooms) >= 1)) problems.push('A home needs at least 1 bedroom.');
  if (!(number(draft.bathrooms) >= 1)) problems.push('A home needs at least 1 bathroom.');
  if (!(number(draft.rooms) >= number(draft.bedrooms))) {
    problems.push('Rooms cannot be fewer than bedrooms.');
  }
  if (number(draft.living) > number(draft.area)) {
    problems.push('Living area cannot be larger than the total area.');
  }
  if (draft.built !== '' && draft.built != null) {
    const built = number(draft.built);
    if (!(built >= 1800 && built <= thisYear + 10)) {
      problems.push(`The build year must be between 1800 and ${thisYear + 10}.`);
    }
  }

  return problems;
}
