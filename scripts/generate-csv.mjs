// Regenerates why.csv, aint.csv, tell.csv and pleaseee.csv from
// src/lib/listings.js so the export matches the catalogue the app shows.
//   node scripts/generate-csv.mjs
// Keeps the original conventions: ';' separators, CRLF line endings, an empty
// cell for a missing value, and the same file encodings.

import { mkdirSync, writeFileSync } from 'node:fs';
import { demoListings, listingTitle, propertyTypes } from '../src/lib/listings.js';

const cell = (value) => (value == null ? '' : String(value));
const byId = (a, b) => a.localeCompare(b, 'en', { numeric: true });

mkdirSync(new URL('../data', import.meta.url), { recursive: true });

function write(name, header, rows, encoding = 'utf8') {
  const lines = [header.join(';'), ...rows.map((row) => row.map(cell).join(';'))];
  writeFileSync(new URL(`../${name}`, import.meta.url), `${lines.join('\r\n')}\r\n`, encoding);
  console.log(`Wrote ${name} — ${rows.length} rows.`);
}

const listings = [...demoListings].sort((a, b) => byId(a.id, b.id));

// why.csv — property types
write(
  'data/why.csv',
  ['property_type_id', 'type_name'],
  propertyTypes.map((name, index) => [index + 1, name])
);

// aint.csv — one row per building
const buildings = new Map();
for (const home of listings) {
  if (buildings.has(home.buildingId)) continue;
  buildings.set(home.buildingId, [
    home.buildingId,
    home.country,
    [home.city, home.region, home.country].filter(Boolean).join(' | '),
    home.built,
    home.floors
  ]);
}
write(
  'data/aint.csv',
  ['building_id', 'country_name', 'location', 'construction_year', 'total_floors'],
  [...buildings.values()].sort((a, b) => byId(a[0], b[0]))
);

// tell.csv — one row per property
write(
  'data/tell.csv',
  [
    'property_id',
    'building_id',
    'property_type_id',
    'floor',
    'rooms',
    'bedrooms',
    'bathrooms',
    'total_area_m2',
    'living_area_m2'
  ],
  listings.map((home) => [
    home.propertyId,
    home.buildingId,
    propertyTypes.indexOf(home.type) + 1,
    home.floor,
    home.rooms,
    home.bedrooms,
    home.bathrooms,
    home.area,
    home.living
  ])
);

// pleaseee.csv — one row per listing (latin1, as exported, so m² stays byte 0xB2)
write(
  'data/pleaseee.csv',
  ['listing_id', 'property_id', 'title', 'price_in_usd', 'image_url', 'listing_url'],
  listings.map((home) => [
    home.id,
    home.propertyId,
    listingTitle(home),
    home.price,
    home.image,
    home.url
  ]),
  'latin1'
);
