// The catalogue comes from the 3NF export in data/ (countries, locations,
// properties). scripts/generate-catalogue.mjs turns those CSV files into
// src/lib/catalogue.js, supabase/seed.sql and the catalogue migration, so the
// app, the seed and the database always hold the same rows.

import {
  catalogueCountries,
  catalogueLocations,
  catalogueProperties
} from './catalogue.js';

/** Photo rules shared by the add-home form and its validator. */
export const PHOTO_LIMIT = 2 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const propertyTypes = [
  'Apartment',
  'Condo',
  'Cottage',
  'House',
  'Multilevel Apartment',
  'Penthouse',
  'Studio Apartment',
  'Villa'
];

const countryById = new Map(catalogueCountries.map((row) => [row.country_id, row.country]));
const locationById = new Map(catalogueLocations.map((row) => [row.location_id, row.location]));

/** Collapses stray double spaces that come with the exported titles. */
export function cleanTitle(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

/** Reads the home type from the first words of a property title. */
export function deriveType(title) {
  const text = cleanTitle(title).toLowerCase();
  if (text.startsWith('studio apartment')) return 'Studio Apartment';
  if (text.startsWith('multilevel apartment')) return 'Multilevel Apartment';
  if (text.startsWith('penthouse')) return 'Penthouse';
  if (text.startsWith('apartment')) return 'Apartment';
  if (text.startsWith('villa')) return 'Villa';
  if (text.startsWith('house')) return 'House';
  if (text.startsWith('cottage')) return 'Cottage';
  if (text.startsWith('condo')) return 'Condo';
  return 'Apartment';
}

/** One app listing from a property row plus its country and location text. */
export function catalogueToListing(property, country, location) {
  const number = (value) => (value == null || value === '' ? null : Number(value));
  const locationText = cleanTitle(location ?? '');
  const city = locationText.split(',')[0].trim() || country;
  return {
    id: property.property_id,
    propertyId: property.property_id,
    countryId: property.country_id,
    locationId: property.location_id,
    name: cleanTitle(property.title),
    type: deriveType(property.title),
    country,
    location: locationText,
    region: locationText || country,
    city,
    place: city,
    price: number(property.price_in_usd),
    built: number(property.building_construction_year),
    floors: number(property.building_total_floors),
    floor: number(property.apartment_floor),
    rooms: number(property.apartment_rooms),
    bedrooms: number(property.apartment_bedrooms),
    bathrooms: number(property.apartment_bathrooms),
    area: number(property.apartment_total_area),
    living: number(property.apartment_living_area),
    image: property.image ?? '',
    url: property.url ?? ''
  };
}

export const demoListings = catalogueProperties.map((property) =>
  catalogueToListing(
    property,
    countryById.get(property.country_id) ?? '',
    locationById.get(property.location_id) ?? ''
  )
);

export const countries = catalogueCountries.map((row) => row.country).sort();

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
  const place = home.city || home.place || home.country;
  const country = home.country && home.country !== place ? `, ${home.country}` : '';
  return `${home.type} in ${place}${country}`;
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
  if (!String(draft.location ?? '').trim()) problems.push('A location is required.');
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
