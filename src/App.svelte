<script>
  import { onMount } from 'svelte';
  import { api, isLive } from './lib/api.js';
  import AuthScreen from './lib/AuthScreen.svelte';
  import Nav from './lib/Nav.svelte';
  import PreferencesScreen from './lib/PreferencesScreen.svelte';
  import DiscoverScreen from './lib/DiscoverScreen.svelte';
  import MatchesScreen from './lib/MatchesScreen.svelte';
  import AddHouseScreen from './lib/AddHouseScreen.svelte';
  import { validateListing } from './lib/listings.js';

  let booting = $state(true);
  let bootError = $state('');
  let user = $state(null);
  let prefs = $state(null);
  let view = $state('discover');
  let listings = $state([]);
  let swipes = $state([]);
  let purchases = $state([]);
  let toast = $state('');
  let writeError = $state(null);

  const writeTitles = { insert: 'Insert', update: 'Update', delete: 'Delete' };

  let toastTimer;

  function flash(message) {
    toast = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = ''), 2600);
  }

  onMount(async () => {
    try {
      const session = await api.getSession();
      if (session?.user) {
        user = session.user;
        await hydrate(session.user.id);
        if (!prefs) view = 'preferences';
      }
    } catch (error) {
      bootError = error.message;
    }
    booting = false;
  });

  async function hydrate(userId) {
    const [loadedPrefs, loadedListings, loadedSwipes, loadedPurchases] = await Promise.all([
      api.getPreferences(userId),
      api.getListings(),
      api.getSwipes(userId),
      api.getPurchases(userId)
    ]);
    prefs = loadedPrefs;
    listings = loadedListings;
    swipes = loadedSwipes;
    purchases = loadedPurchases.map((purchase) => purchase.listing_id);
  }

  async function handleAuthed(authedUser) {
    user = authedUser;
    try {
      await hydrate(authedUser.id);
      view = prefs ? 'discover' : 'preferences';
      if (!prefs) flash(`Welcome, ${authedUser.name || 'hon'}. Let's find your place.`);
    } catch (error) {
      bootError = error.message;
    }
  }

  async function savePrefs(next) {
    try {
      const saved = await api.savePreferences(user.id, next);
      prefs = saved;
      view = 'discover';
      flash('Preferences saved — your deck is up to date.');
    } catch (error) {
      writeError = { kind: 'update', message: error.message || 'Your preferences were not saved.' };
    }
  }

  async function addHouse(draft) {
    const problems = validateListing(draft);
    if (problems.length) {
      writeError = { kind: 'insert', message: problems.join(' ') };
      return;
    }
    try {
      const created = await api.createListing(draft);
      listings = [...listings, created];
      view = 'discover';
      flash(`Added ${created.name}.`);
    } catch (error) {
      writeError = { kind: 'insert', message: error.message || 'The home was not added.' };
    }
  }

  async function handleSwipe(listingId, direction) {
    const optimistic = [...swipes.filter((s) => s.listing_id !== listingId), {
      listing_id: listingId,
      direction
    }];
    const snapshot = swipes;
    swipes = optimistic;
    try {
      await api.recordSwipe(user.id, listingId, direction);
      const liked = listings.find((l) => l.id === listingId);
      if (direction === 'like' && liked) flash(`Saved ${liked.name}`);
    } catch (error) {
      swipes = snapshot;
      writeError = { kind: 'insert', message: error.message || "That swipe couldn't be saved." };
    }
  }

  async function unmatch(listingId) {
    const snapshot = swipes;
    swipes = swipes.filter((s) => s.listing_id !== listingId);
    try {
      await api.removeSwipe(user.id, listingId);
    } catch (error) {
      swipes = snapshot;
      writeError = { kind: 'delete', message: error.message || "That match couldn't be removed." };
    }
  }

  async function buy(home) {
    try {
      await api.buyListing(user.id, home.id);
      purchases = [...purchases, home.id];
      flash(`Bought ${home.name} — it won't show up again.`);
    } catch (error) {
      writeError = { kind: 'insert', message: error.message || 'That purchase was not recorded.' };
    }
  }

  async function resetDeck() {
    try {
      await api.resetDeck(user.id);
      swipes = [];
      flash('Deck reset — every home is back.');
    } catch (error) {
      writeError = { kind: 'delete', message: error.message || 'Your deck was not reset.' };
    }
  }

  async function signOut() {
    await api.signOut();
    user = null;
    prefs = null;
    swipes = [];
    listings = [];
    purchases = [];
    view = 'discover';
  }

  let likes = $derived(swipes.filter((s) => s.direction === 'like'));
  let passes = $derived(swipes.filter((s) => s.direction === 'pass').length);
  let matchedIds = $derived(new Set(likes.map((s) => s.listing_id)));
  let boughtIds = $derived(new Set(purchases));
  let matches = $derived(listings.filter((l) => matchedIds.has(l.id)));

  let deck = $derived.by(() => {
    if (!prefs) return [];
    const seen = new Set(swipes.map((s) => s.listing_id));
    return listings.filter((listing) => {
      if (seen.has(listing.id)) return false;
      if (boughtIds.has(listing.id)) return false;
      if (
        prefs.country_name &&
        prefs.country_name !== 'Any country' &&
        listing.country !== prefs.country_name
      ) {
        return false;
      }
      if (listing.price < prefs.min_price || listing.price > prefs.max_price) return false;
      if ((listing.bedrooms ?? 0) < prefs.min_bedrooms) return false;
      if (prefs.types?.length && !prefs.types.includes(listing.type)) return false;
      return true;
    });
  });
</script>

{#if booting}
  <div class="splash">
    <span class="mark">a<span class="grad">PART</span>-of-you</span>
    <p>finding your people, one home at a time…</p>
  </div>
{:else if bootError}
  <div class="splash">
    <span class="mark">a<span class="grad">PART</span>-of-you</span>
    <p class="err">{bootError}</p>
    <button class="btn" onclick={() => location.reload()}>Try again</button>
  </div>
{:else if !user}
  <AuthScreen live={isLive} onauthed={handleAuthed} />
{:else if !prefs}
  <PreferencesScreen initial={null} onboarding={true} onsave={savePrefs} oncancel={null} />
{:else}
  <Nav {user} {view} {likes} live={isLive} onselect={(next) => (view = next)} onsignout={signOut} />
  <main>
    {#if view === 'matches'}
      <MatchesScreen
        {matches}
        bought={boughtIds}
        onbuy={buy}
        onunmatch={unmatch}
        ondiscover={() => (view = 'discover')}
      />
    {:else if view === 'add'}
      <AddHouseScreen onadd={addHouse} oncancel={() => (view = 'discover')} />
    {:else if view === 'preferences'}
      <PreferencesScreen
        initial={prefs}
        onboarding={false}
        onsave={savePrefs}
        oncancel={() => (view = 'discover')}
      />
    {:else}
      <DiscoverScreen
        {deck}
        likes={likes.length}
        {passes}
        {prefs}
        {isLive}
        onswipe={handleSwipe}
        onedit={() => (view = 'preferences')}
        onreset={resetDeck}
        onmatches={() => (view = 'matches')}
      />
    {/if}
  </main>
  {#if toast}<div class="toast" role="status">{toast}</div>{/if}
  {#if writeError}
    <div class="modal-backdrop">
      <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="write-error-title">
        <span class="pill">{writeError.kind} blocked</span>
        <h2 id="write-error-title">{writeTitles[writeError.kind]} error</h2>
        <p>{writeError.message}</p>
        <p class="modal-note">The request was blocked before it changed anything.</p>
        <button class="btn btn-primary" onclick={() => (writeError = null)}>Close</button>
      </div>
    </div>
  {/if}
{/if}

<style>
  .splash {
    min-height: 100dvh;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 0.9rem;
    padding: 2rem;
    text-align: center;
  }
  .mark {
    font-family: 'Fraunces', Georgia, serif;
    font-size: clamp(2rem, 6vw, 2.8rem);
    letter-spacing: -0.04em;
    font-weight: 600;
  }
  .grad {
    background: var(--grad);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .splash p { color: var(--muted); font-size: 0.95rem; }

  main { padding-bottom: 6rem; }

  .toast {
    position: fixed;
    left: 50%;
    bottom: 5.5rem;
    transform: translateX(-50%);
    z-index: 40;
    background: var(--ink);
    color: #fff;
    padding: 0.7rem 1.15rem;
    border-radius: 999px;
    font-size: 0.85rem;
    font-weight: 500;
    box-shadow: var(--shadow-lg);
    animation: rise 0.25s ease;
    max-width: calc(100vw - 2rem);
    text-align: center;
  }

  @keyframes rise {
    from { opacity: 0; transform: translate(-50%, 8px); }
    to { opacity: 1; transform: translate(-50%, 0); }
  }

  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: grid;
    place-items: center;
    padding: 1.2rem;
    background: rgba(32, 18, 26, 0.45);
    backdrop-filter: blur(3px);
  }
  .modal {
    width: min(420px, 100%);
    display: grid;
    gap: 0.7rem;
    justify-items: start;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-lg);
    padding: 1.5rem;
    box-shadow: var(--shadow-lg);
    animation: pop 0.18s ease;
  }
  @keyframes pop {
    from { opacity: 0; transform: translateY(8px) scale(0.98); }
    to { opacity: 1; transform: none; }
  }
  .modal h2 { font-size: 1.5rem; }
  .modal p { font-size: 0.9rem; line-height: 1.55; color: #5c4c54; }
  .modal-note { font-size: 0.78rem !important; color: var(--muted) !important; }
  .modal .btn { margin-top: 0.35rem; }

  @media (min-width: 900px) {
    .toast { bottom: 2.5rem; }
  }
</style>
