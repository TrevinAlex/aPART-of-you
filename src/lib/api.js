import { createClient } from '@supabase/supabase-js';
import { demoListings } from './listings.js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isLive = Boolean(url && anonKey);
const supabase = isLive ? createClient(url, anonKey) : null;

/* ------------------------------------------------------------------ *
 * Demo mode: same API, backed by localStorage, used when the Supabase
 * environment variables are missing so the site can be walked through.
 * ------------------------------------------------------------------ */

const KEY = 'apart-of-you-demo-v2';
const blankState = () => ({ users: {}, session: null, prefs: {}, swipes: [] });

function readState() {
  try {
    return { ...blankState(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return blankState();
  }
}

function writeState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function publicUser(record) {
  return { id: record.id, email: record.email, name: record.name || '' };
}

/* ------------------------------------------------------------------ *
 * Shared helpers
 * ------------------------------------------------------------------ */

/** `listing_cards` joins listings → properties → buildings → property_types. */
function rowToListing(row) {
  const region = row.region ?? null;
  const city = row.city ?? null;
  const place = city || region || row.country_name;
  const number = (value) => (value == null ? null : Number(value));

  return {
    id: row.listing_id,
    propertyId: row.property_id,
    buildingId: row.building_id,
    name: `${row.type_name} in ${place}`,
    type: row.type_name,
    country: row.country_name,
    region,
    city,
    place,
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
    if (!data.session) return { needsConfirmation: true };
    await supabase.from('profiles').upsert({ id: data.user.id, full_name: name });
    return { user: { id: data.user.id, email, name } };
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
    if (!isLive) return demoListings;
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
      .select('property_id, direction')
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
      .upsert({ user_id: userId, property_id: listingId, direction });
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
      .eq('property_id', listingId);
    if (error) throw new Error(error.message);
  },

  /** Wipes swipe history for the signed-in user so the deck starts over. */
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
