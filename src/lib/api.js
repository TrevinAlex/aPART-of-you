import { supabase, isLive } from '#lib/supabaseClient.js';
import { demoListings, cleanTitle, listingTitle } from '#lib/listings.js';

export { isLive };

const PHOTO_BUCKET = 'listing-photos';

/** Reads an uploaded photo as a data URL (demo mode, browser storage only). */
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('That photo could not be read.'));
    reader.readAsDataURL(file);
  });
}

/** Uploads a photo to the public bucket and returns its public URL. */
async function uploadListingPhoto(file, listingId) {
  const extension =
    (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${listingId}.${extension}`;
  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: true });
  if (error) throw new Error(error.message);
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

/* ------------------------------------------------------------------ *
 * Demo mode: same API, backed by localStorage, used when the Supabase
 * environment variables are missing so the site can be walked through.
 * ------------------------------------------------------------------ */

const KEY = 'apart-of-you-demo-v2';
const blankState = () => ({
  users: {},
  session: null,
  prefs: {},
  swipes: [],
  listings: [],
  purchases: []
});

function readState() {
  if (typeof localStorage === 'undefined') return blankState();
  try {
    return { ...blankState(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return blankState();
  }
}

function writeState(state) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(state));
}

function publicUser(record) {
  return { id: record.id, email: record.email, name: record.name || '' };
}

/* ------------------------------------------------------------------ *
 * Shared helpers
 * ------------------------------------------------------------------ */

/** `listing_cards` joins listings → properties → locations → countries. */
function rowToListing(row) {
  const number = (value) => (value == null ? null : Number(value));
  const location = cleanTitle(row.location ?? '');
  const city = location.split(',')[0].trim() || row.country_name;

  return {
    id: row.listing_id,
    propertyId: row.property_id,
    countryId: row.country_id,
    locationId: row.location_id,
    name: cleanTitle(row.title),
    type: row.type_name,
    country: row.country_name,
    location,
    region: location,
    city,
    place: city,
    price: Number(row.price_in_usd),
    built: row.construction_year ?? null,
    floors: row.total_floors ?? null,
    floor: row.floor ?? null,
    rooms: row.rooms ?? null,
    bedrooms: row.bedrooms ?? null,
    bathrooms: row.bathrooms ?? null,
    area: number(row.total_area_m2),
    living: number(row.living_area_m2),
    image: row.image_url,
    url: row.listing_url
  };
}

/** Finds the country row by name, or adds it when it is new. */
async function resolveCountryId(name) {
  const { data, error } = await supabase
    .from('countries')
    .select('country_id')
    .eq('country', name)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) return data.country_id;
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  const countryId = `C-${Date.now().toString(36).toUpperCase()}${suffix}`;
  const { error: insertError } = await supabase
    .from('countries')
    .insert({ country_id: countryId, country: name });
  if (insertError) throw new Error(insertError.message);
  return countryId;
}

/** Finds the location row for a country, or adds it when it is new. */
async function resolveLocationId(location, countryId) {
  const { data, error } = await supabase
    .from('locations')
    .select('location_id')
    .eq('location', location)
    .eq('country_id', countryId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) return data.location_id;
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  const locationId = `L-${Date.now().toString(36).toUpperCase()}${suffix}`;
  const { error: insertError } = await supabase
    .from('locations')
    .insert({ location_id: locationId, location, country_id: countryId });
  if (insertError) throw new Error(insertError.message);
  return locationId;
}

function rowToPrefs(row) {
  return {
    country_name: row.country_name ?? 'Any country',
    min_price: Number(row.min_price ?? 0),
    max_price: Number(row.max_price ?? 1200000),
    min_bedrooms: row.min_bedrooms ?? 0,
    types: row.types ?? [],
    move_in: row.move_in ?? 'Right away'
  };
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

export const api = {
  async getSession() {
    if (!isLive) {
      const state = readState();
      if (!state.session) return null;
      const record = state.users[state.session];
      return record ? { user: publicUser(record) } : null;
    }
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(error.message);
    const user = data.session?.user;
    if (!user) return null;
    return {
      user: { id: user.id, email: user.email, name: user.user_metadata?.full_name ?? '' }
    };
  },

  async signUp(email, password, name) {
    if (!isLive) {
      const state = readState();
      const key = email.toLowerCase();
      if (state.users[key]) throw new Error('An account with that email already exists. Try logging in.');
      if (password.length < 6) throw new Error('Use at least 6 characters for your password.');
      const record = {
        id: 'demo-' + Math.random().toString(36).slice(2, 10),
        email: key,
        name,
        password
      };
      state.users[key] = record;
      state.session = key;
      writeState(state);
      return { user: publicUser(record) };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } }
    });
    if (error) throw new Error(error.message);

    const created = data.user;
    if (!created) throw new Error('Your account could not be created. Try again.');

    if (!data.session) {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw new Error(signInError.message);
    }

    await supabase.from('profiles').upsert({ id: created.id, full_name: name });
    return { user: { id: created.id, email, name } };
  },

  async signIn(email, password) {
    if (!isLive) {
      const state = readState();
      const key = email.toLowerCase();
      const record = state.users[key];
      if (!record || record.password !== password) throw new Error('Email or password is incorrect.');
      state.session = key;
      writeState(state);
      return { user: publicUser(record) };
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return {
      user: {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.full_name ?? ''
      }
    };
  },

  async signOut() {
    if (!isLive) {
      const state = readState();
      state.session = null;
      writeState(state);
      return;
    }
    await supabase.auth.signOut();
  },

  async getPreferences(userId) {
    if (!isLive) {
      const prefs = readState().prefs[userId];
      return prefs ?? null;
    }
    const { data, error } = await supabase
      .from('preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? rowToPrefs(data) : null;
  },

  async savePreferences(userId, prefs) {
    if (!isLive) {
      const state = readState();
      state.prefs[userId] = prefs;
      writeState(state);
      return prefs;
    }
    const { error } = await supabase.from('preferences').upsert({
      user_id: userId,
      country_name: prefs.country_name,
      min_price: prefs.min_price,
      max_price: prefs.max_price,
      min_bedrooms: prefs.min_bedrooms,
      types: prefs.types,
      move_in: prefs.move_in,
      updated_at: new Date().toISOString()
    });
    if (error) throw new Error(error.message);
    return prefs;
  },

  async getListings() {
    if (!isLive) {
      const state = readState();
      return [...demoListings, ...(state.listings ?? [])];
    }
    const { data, error } = await supabase
      .from('listing_cards')
      .select('*')
      .order('listing_id', { ascending: true });
    if (error) throw new Error(error.message);
    return data.map(rowToListing);
  },

  async getSwipes(userId) {
    if (!isLive) {
      return readState().swipes.filter((s) => s.user_id === userId);
    }
    const { data, error } = await supabase
      .from('swipes')
      .select('listing_id, direction')
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return data.map((row) => ({ listing_id: row.listing_id, direction: row.direction }));
  },

  async recordSwipe(userId, listingId, direction) {
    if (!isLive) {
      const state = readState();
      state.swipes = state.swipes.filter(
        (s) => !(s.user_id === userId && s.listing_id === listingId)
      );
      state.swipes.push({ user_id: userId, listing_id: listingId, direction });
      writeState(state);
      return;
    }
    const { error } = await supabase
      .from('swipes')
      .upsert(
        { user_id: userId, listing_id: listingId, direction },
        { onConflict: 'user_id,listing_id' }
      );
    if (error) throw new Error(error.message);
  },

  async removeSwipe(userId, listingId) {
    if (!isLive) {
      const state = readState();
      state.swipes = state.swipes.filter(
        (s) => !(s.user_id === userId && s.listing_id === listingId)
      );
      writeState(state);
      return;
    }
    const { error } = await supabase
      .from('swipes')
      .delete()
      .eq('user_id', userId)
      .eq('listing_id', listingId);
    if (error) throw new Error(error.message);
  },

  /**
   * Adds a home to the catalogue: one new property and its listing row.
   * Validation happens before this is called; anything the database rejects
   * is rolled back here so no orphan property is left behind.
   */
  async createListing(draft) {
    const stamp =
      Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
    const propertyId = `P-${stamp}`;
    const listingId = `LST-${stamp}`;

    const location = cleanTitle(draft.location);
    const place = location.split(',')[0].trim() || draft.country;
    const area = Number(draft.area);
    const rooms = Number(draft.rooms);
    const living = draft.living === '' || draft.living == null ? area : Number(draft.living);
    const built = draft.built === '' || draft.built == null ? null : Number(draft.built);
    const title = listingTitle({ type: draft.type, city: place, country: draft.country });

    const image = isLive
      ? await uploadListingPhoto(draft.photo, listingId)
      : await fileToDataUrl(draft.photo);

    const listing = {
      id: listingId,
      propertyId,
      name: title,
      type: draft.type,
      country: draft.country,
      location,
      region: location,
      city: place,
      place,
      price: Number(draft.price),
      built,
      floors: Number(draft.floors),
      floor: Number(draft.floor),
      rooms,
      bedrooms: Number(draft.bedrooms),
      bathrooms: Number(draft.bathrooms),
      area,
      living,
      image,
      url: draft.url || null
    };

    if (!isLive) {
      const state = readState();
      state.listings = [...(state.listings ?? []), listing];
      writeState(state);
      return listing;
    }

    const countryId = await resolveCountryId(draft.country);
    const locationId = await resolveLocationId(location, countryId);

    const property = {
      property_id: propertyId,
      title,
      building_construction_year: built,
      building_total_floors: Number(draft.floors),
      apartment_floor: Number(draft.floor),
      apartment_rooms: rooms,
      apartment_bedrooms: Number(draft.bedrooms),
      apartment_bathrooms: Number(draft.bathrooms),
      apartment_total_area: area,
      apartment_living_area: living,
      price_in_usd: listing.price,
      image: listing.image,
      url: listing.url,
      country_id: countryId,
      location_id: locationId
    };

    try {
      const { error: propertyError } = await supabase.from('properties').insert(property);
      if (propertyError) throw new Error(propertyError.message);
      const { error: listingError } = await supabase.from('listings').insert({
        listing_id: listingId,
        property_id: propertyId
      });
      if (listingError) throw new Error(listingError.message);
    } catch (error) {
      await supabase.from('listings').delete().eq('listing_id', listingId);
      await supabase.from('properties').delete().eq('property_id', propertyId);
      throw error;
    }

    return listing;
  },

  /** Whether the signed-in account may use the admin console. */
  async getIsAdmin(userId) {
    if (!isLive) {
      const record = Object.values(readState().users ?? {}).find((u) => u.id === userId);
      return record?.email === 'admin@apartofyou';
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return Boolean(data?.is_admin);
  },

  /**
   * Admin edit: rewrites the property row in place, which also updates the
   * listing card because it reads straight from properties.
   */
  async updateListing(home, draft) {
    const location = cleanTitle(draft.location);
    const place = location.split(',')[0].trim() || draft.country;
    const area = Number(draft.area);
    const living = draft.living === '' || draft.living == null ? area : Number(draft.living);
    const built = draft.built === '' || draft.built == null ? null : Number(draft.built);

    const updated = {
      ...home,
      name: listingTitle({ type: draft.type, city: place, country: draft.country }),
      type: draft.type,
      country: draft.country,
      location,
      region: location,
      city: place,
      place,
      price: Number(draft.price),
      built,
      floors: Number(draft.floors),
      floor: Number(draft.floor),
      rooms: Number(draft.rooms),
      bedrooms: Number(draft.bedrooms),
      bathrooms: Number(draft.bathrooms),
      area,
      living,
      image: draft.image,
      url: draft.url || null
    };

    if (!isLive) {
      const state = readState();
      state.listings = (state.listings ?? []).map((l) => (l.id === home.id ? updated : l));
      writeState(state);
      return updated;
    }

    const countryId = await resolveCountryId(updated.country);
    const locationId = await resolveLocationId(location, countryId);

    const { error: propertyError } = await supabase
      .from('properties')
      .update({
        title: updated.name,
        building_construction_year: built,
        building_total_floors: updated.floors,
        apartment_floor: updated.floor,
        apartment_rooms: updated.rooms,
        apartment_bedrooms: updated.bedrooms,
        apartment_bathrooms: updated.bathrooms,
        apartment_total_area: area,
        apartment_living_area: living,
        price_in_usd: updated.price,
        image: updated.image,
        url: updated.url,
        country_id: countryId,
        location_id: locationId
      })
      .eq('property_id', home.propertyId);
    if (propertyError) throw new Error(propertyError.message);

    updated.countryId = countryId;
    updated.locationId = locationId;
    return updated;
  },

  /**
   * Admin delete: drops the listing and its property. Swipes and purchases
   * cascade with the listing.
   */
  async deleteListing(home) {
    if (!isLive) {
      const state = readState();
      state.listings = (state.listings ?? []).filter((l) => l.id !== home.id);
      writeState(state);
      return;
    }

    const { error: listingError } = await supabase
      .from('listings')
      .delete()
      .eq('listing_id', home.id);
    if (listingError) throw new Error(listingError.message);

    if (home.propertyId) {
      const { error: propertyError } = await supabase
        .from('properties')
        .delete()
        .eq('property_id', home.propertyId);
      if (propertyError) throw new Error(propertyError.message);
    }
  },

  /**
   * Who is already attached to a listing: people who saved it and whoever
   * bought it. The admin console warns about them before an edit or delete.
   */
  async getListingAudience(listingId) {
    if (!isLive) {
      const state = readState();
      const people = new Map();
      for (const swipe of state.swipes ?? []) {
        if (swipe.listing_id === listingId && swipe.direction === 'like') {
          people.set(swipe.user_id, 'saved');
        }
      }
      for (const purchase of state.purchases ?? []) {
        if (purchase.listing_id !== listingId) continue;
        const status = purchase.status ?? 'approved';
        if (status === 'rejected') continue;
        people.set(purchase.user_id, status === 'approved' ? 'bought' : 'asked');
      }
      return [...people].map(([id, reason]) => {
        const record = Object.values(state.users ?? {}).find((user) => user.id === id);
        return { email: record?.email ?? 'unknown', full_name: record?.name ?? '', reason };
      });
    }
    const { data, error } = await supabase.rpc('listing_audience', { p_listing_id: listingId });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      email: row.email,
      full_name: row.full_name ?? '',
      reason: row.reason
    }));
  },

  /** Ids of every sold home, so the catalogue can hide them for all users. */
  async getSoldListingIds() {
    if (!isLive) {
      return [
        ...new Set(
          (readState().purchases ?? [])
            .filter((purchase) => (purchase.status ?? 'approved') === 'approved')
            .map((purchase) => purchase.listing_id)
        )
      ];
    }
    const { data, error } = await supabase.rpc('bought_listing_ids');
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async getPurchases(userId) {
    if (!isLive) {
      return (readState().purchases ?? []).filter((p) => p.user_id === userId);
    }
    const { data, error } = await supabase
      .from('purchases')
      .select('listing_id, status')
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return data;
  },

  /**
   * Asks an admin to confirm a purchase. The home is not sold until an admin
   * says yes. Returns 'pending', 'sold' or 'missing'.
   */
  async requestPurchase(userId, listingId) {
    if (!isLive) {
      const state = readState();
      state.purchases = state.purchases ?? [];
      const approved = state.purchases.find(
        (p) => p.listing_id === listingId && (p.status ?? 'approved') === 'approved'
      );
      if (approved && approved.user_id !== userId) return 'sold';
      const mine = state.purchases.find(
        (p) => p.user_id === userId && p.listing_id === listingId
      );
      if (mine) {
        mine.status = 'pending';
      } else {
        state.purchases.push({ user_id: userId, listing_id: listingId, status: 'pending' });
      }
      writeState(state);
      return 'pending';
    }
    const { data, error } = await supabase.rpc('request_purchase', {
      p_listing_id: listingId
    });
    if (error) throw new Error(error.message);
    return data ?? 'pending';
  },

  /** Takes back a request that is still waiting for an admin. */
  async cancelPurchaseRequest(userId, listingId) {
    if (!isLive) {
      const state = readState();
      state.purchases = (state.purchases ?? []).filter(
        (p) =>
          !(
            p.user_id === userId &&
            p.listing_id === listingId &&
            p.status === 'pending'
          )
      );
      writeState(state);
      return;
    }
    const { error } = await supabase
      .from('purchases')
      .delete()
      .eq('user_id', userId)
      .eq('listing_id', listingId)
      .eq('status', 'pending');
    if (error) throw new Error(error.message);
  },

  /** Admin queue: every purchase waiting for a yes or a no. */
  async getPurchaseRequests() {
    if (!isLive) {
      const state = readState();
      return (state.purchases ?? [])
        .filter((purchase) => purchase.status === 'pending')
        .map((purchase) => {
          const record = Object.values(state.users ?? {}).find(
            (user) => user.id === purchase.user_id
          );
          return {
            listing_id: purchase.listing_id,
            user_id: purchase.user_id,
            email: record?.email ?? 'unknown',
            full_name: record?.name ?? '',
            requested_at: purchase.requested_at ?? null
          };
        });
    }
    const { data, error } = await supabase.rpc('purchase_requests');
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  /** Admin decision on a purchase request: 'approved', 'rejected', 'sold' or 'missing'. */
  async decidePurchase(userId, listingId, approve) {
    if (!isLive) {
      const state = readState();
      state.purchases = state.purchases ?? [];
      const mine = state.purchases.find(
        (p) => p.user_id === userId && p.listing_id === listingId && p.status === 'pending'
      );
      if (!mine) return 'missing';
      if (approve) {
        const taken = state.purchases.some(
          (p) => p.listing_id === listingId && (p.status ?? 'approved') === 'approved'
        );
        if (taken) return 'sold';
        mine.status = 'approved';
        for (const other of state.purchases) {
          if (other.listing_id === listingId && other.status === 'pending') {
            other.status = 'rejected';
          }
        }
        writeState(state);
        return 'approved';
      }
      mine.status = 'rejected';
      writeState(state);
      return 'rejected';
    }
    const { data, error } = await supabase.rpc('decide_purchase', {
      p_user_id: userId,
      p_listing_id: listingId,
      p_approve: approve
    });
    if (error) throw new Error(error.message);
    return data ?? 'missing';
  },

  /** Wipes swipe history for the signed-in user so the deck starts over. Bought
   * homes stay bought, so they still stay out of the deck. */
  async resetDeck(userId) {
    if (!isLive) {
      const state = readState();
      state.swipes = state.swipes.filter((s) => s.user_id !== userId);
      writeState(state);
      return;
    }
    const { error } = await supabase.from('swipes').delete().eq('user_id', userId);
    if (error) throw new Error(error.message);
  }
};