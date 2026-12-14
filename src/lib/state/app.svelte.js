import { api } from '#lib/api.js';
import { validateListing } from '#lib/listings.js';

class AppState {
  booting = $state(true);
  bootError = $state('');
  user = $state(null);
  isAdmin = $state(false);
  prefs = $state(null);
  listings = $state([]);
  swipes = $state([]);
  purchases = $state([]);
  soldIds = $state(new Set());
  toast = $state('');
  writeError = $state(null);

  #toastTimer;

  likes = $derived(this.swipes.filter((s) => s.direction === 'like'));
  passes = $derived(this.swipes.filter((s) => s.direction === 'pass').length);
  matchedIds = $derived(new Set(this.likes.map((s) => s.listing_id)));
  boughtIds = $derived(
    new Set(this.purchases.filter((p) => p.status === 'approved').map((p) => p.listing_id))
  );
  pendingIds = $derived(
    new Set(this.purchases.filter((p) => p.status === 'pending').map((p) => p.listing_id))
  );
  rejectedIds = $derived(
    new Set(this.purchases.filter((p) => p.status === 'rejected').map((p) => p.listing_id))
  );
  /** Anything the user already asked for stays out of the deck. */
  requestedIds = $derived(new Set(this.purchases.map((p) => p.listing_id)));
  matches = $derived(this.listings.filter((l) => this.matchedIds.has(l.id)));

  deck = $derived.by(() => {
    if (!this.prefs) return [];
    const seen = new Set(this.swipes.map((s) => s.listing_id));
    return this.listings.filter((listing) => {
      if (seen.has(listing.id)) return false;
      if (this.requestedIds.has(listing.id)) return false;
      if (this.soldIds.has(listing.id)) return false;
      if (
        this.prefs.country_name &&
        this.prefs.country_name !== 'Any country' &&
        listing.country !== this.prefs.country_name
      ) {
        return false;
      }
      if (listing.price < this.prefs.min_price || listing.price > this.prefs.max_price) return false;
      if ((listing.bedrooms ?? 0) < this.prefs.min_bedrooms) return false;
      if (this.prefs.types?.length && !this.prefs.types.includes(listing.type)) return false;
      return true;
    });
  });

  flash = (message) => {
    this.toast = message;
    clearTimeout(this.#toastTimer);
    this.#toastTimer = setTimeout(() => (this.toast = ''), 2600);
  };

  boot = async () => {
    try {
      const session = await api.getSession();
      if (session?.user) {
        this.user = session.user;
        await this.hydrate(session.user.id);
      }
    } catch (error) {
      this.bootError = error.message;
    }
    this.booting = false;
  };

  hydrate = async (userId) => {
    const [loadedPrefs, loadedListings, loadedSwipes, loadedPurchases, admin, sold] =
      await Promise.all([
        api.getPreferences(userId),
        api.getListings(),
        api.getSwipes(userId),
        api.getPurchases(userId),
        api.getIsAdmin(userId),
        api.getSoldListingIds()
      ]);
    this.prefs = loadedPrefs;
    this.listings = loadedListings;
    this.swipes = loadedSwipes;
    this.purchases = loadedPurchases.map((purchase) => ({
      listing_id: purchase.listing_id,
      status: purchase.status ?? 'approved'
    }));
    this.isAdmin = admin;
    this.soldIds = new Set(sold);
  };

  /** Re-reads which homes are sold, e.g. before showing the shortlist. */
  refreshSold = async () => {
    if (!this.user) return;
    this.soldIds = new Set(await api.getSoldListingIds());
  };

  /** Re-reads the caller's purchase rows, so a new decision from an admin shows. */
  refreshPurchases = async () => {
    if (!this.user) return;
    const rows = await api.getPurchases(this.user.id);
    this.purchases = rows.map((row) => ({
      listing_id: row.listing_id,
      status: row.status ?? 'approved'
    }));
  };

  handleAuthed = async (authedUser) => {
    this.user = authedUser;
    try {
      await this.hydrate(authedUser.id);
      if (!this.prefs) this.flash(`Welcome, ${authedUser.name || 'hon'}. Let's find your place.`);
    } catch (error) {
      this.bootError = error.message;
    }
  };

  savePrefs = async (next) => {
    try {
      const saved = await api.savePreferences(this.user.id, next);
      this.prefs = saved;
      this.flash('Preferences saved — your deck is up to date.');
      return true;
    } catch (error) {
      this.writeError = { kind: 'update', message: error.message || 'Your preferences were not saved.' };
      return false;
    }
  };

  addHouse = async (draft) => {
    const problems = validateListing(draft);
    if (problems.length) {
      this.writeError = { kind: 'insert', message: problems.join(' ') };
      return false;
    }
    try {
      const created = await api.createListing(draft);
      this.listings = [...this.listings, created];
      this.flash(`Added ${created.name}.`);
      return true;
    } catch (error) {
      this.writeError = { kind: 'insert', message: error.message || 'The home was not added.' };
      return false;
    }
  };

  /** Admin console: edits a catalogue home in place. */
  updateHouse = async (home, draft) => {
    try {
      const updated = await api.updateListing(home, draft);
      this.listings = this.listings.map((l) => (l.id === home.id ? updated : l));
      this.flash(`Updated ${updated.name}.`);
      return true;
    } catch (error) {
      this.writeError = { kind: 'update', message: error.message || 'That home was not updated.' };
      return false;
    }
  };

  /** Admin console: deletes a catalogue home and its unit/building. */
  removeHouse = async (home) => {
    try {
      await api.deleteListing(home);
      this.listings = this.listings.filter((l) => l.id !== home.id);
      this.swipes = this.swipes.filter((s) => s.listing_id !== home.id);
      this.flash(`Deleted ${home.name}.`);
      return true;
    } catch (error) {
      this.writeError = { kind: 'delete', message: error.message || 'That home was not deleted.' };
      return false;
    }
  };

  handleSwipe = async (listingId, direction) => {
    const optimistic = [
      ...this.swipes.filter((s) => s.listing_id !== listingId),
      { listing_id: listingId, direction }
    ];
    const snapshot = this.swipes;
    this.swipes = optimistic;
    try {
      await api.recordSwipe(this.user.id, listingId, direction);
      const liked = this.listings.find((l) => l.id === listingId);
      if (direction === 'like' && liked) this.flash(`Saved ${liked.name}`);
    } catch (error) {
      this.swipes = snapshot;
      this.writeError = { kind: 'insert', message: error.message || "That swipe couldn't be saved." };
    }
  };

  unmatch = async (listingId) => {
    const snapshot = this.swipes;
    this.swipes = this.swipes.filter((s) => s.listing_id !== listingId);
    try {
      await api.removeSwipe(this.user.id, listingId);
    } catch (error) {
      this.swipes = snapshot;
      this.writeError = { kind: 'delete', message: error.message || "That match couldn't be removed." };
    }
  };

  /** Asks an admin to confirm a purchase; only then is the home sold. */
  buy = async (home) => {
    try {
      const result = await api.requestPurchase(this.user.id, home.id);
      if (result === 'sold') {
        await this.refreshSold();
        this.writeError = {
          kind: 'insert',
          message: 'Uh oh, looks like someone got to it first.'
        };
        return false;
      }
      if (result === 'missing') {
        this.writeError = {
          kind: 'insert',
          message: 'That home is no longer in the catalogue.'
        };
        return false;
      }
      this.purchases = [
        ...this.purchases.filter((p) => p.listing_id !== home.id),
        { listing_id: home.id, status: 'pending' }
      ];
      this.flash(`Request sent — an admin will confirm ${home.name}.`);
      return true;
    } catch (error) {
      this.refreshSold().catch(() => {});
      this.writeError = { kind: 'insert', message: error.message || 'That purchase was not recorded.' };
      return false;
    }
  };

  /** Takes back a waiting request, so the home can be asked for again. */
  cancelRequest = async (home) => {
    try {
      await api.cancelPurchaseRequest(this.user.id, home.id);
      this.purchases = this.purchases.filter((p) => p.listing_id !== home.id);
      this.flash(`Request for ${home.name} cancelled — you can ask again.`);
      return true;
    } catch (error) {
      this.writeError = {
        kind: 'delete',
        message: error.message || 'That request was not cancelled.'
      };
      return false;
    }
  };

  resetDeck = async () => {
    try {
      await api.resetDeck(this.user.id);
      this.swipes = [];
      this.flash('Deck reset — every home is back.');
    } catch (error) {
      this.writeError = { kind: 'delete', message: error.message || 'Your deck was not reset.' };
    }
  };

  signOut = async () => {
    await api.signOut();
    this.user = null;
    this.isAdmin = false;
    this.prefs = null;
    this.swipes = [];
    this.listings = [];
    this.purchases = [];
    this.soldIds = new Set();
  };
}

export const appState = new AppState();