<script>
  import { onMount } from 'svelte';
  import { api, isLive } from './lib/api.js';
  import AuthScreen from './lib/AuthScreen.svelte';
  import Nav from './lib/Nav.svelte';
  import PreferencesScreen from './lib/PreferencesScreen.svelte';
  import DiscoverScreen from './lib/DiscoverScreen.svelte';
  import MatchesScreen from './lib/MatchesScreen.svelte';

  let booting = $state(true);
  let bootError = $state('');
  let user = $state(null);
  let prefs = $state(null);
  let view = $state('discover');
  let listings = $state([]);
  let swipes = $state([]);
  let toast = $state('');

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
    const [loadedPrefs, loadedListings, loadedSwipes] = await Promise.all([
      api.getPreferences(userId),
      api.getListings(),
      api.getSwipes(userId)
    ]);
    prefs = loadedPrefs;
    listings = loadedListings;
    swipes = loadedSwipes;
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
    const saved = await api.savePreferences(user.id, next);
    prefs = saved;
    view = 'discover';
    flash('Preferences saved — your deck is up to date.');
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
      flash("Couldn't save that one. Check your connection.");
    }
  }

  async function unmatch(listingId) {
    const snapshot = swipes;
    swipes = swipes.filter((s) => s.listing_id !== listingId);
    try {
      await api.removeSwipe(user.id, listingId);
    } catch (error) {
      swipes = snapshot;
      flash("Couldn't update your matches.");
    }
  }

  async function resetDeck() {
    try {
      await api.resetDeck(user.id);
      swipes = [];
      flash('Deck reset — every home is back.');
    } catch (error) {
      flash("Couldn't reset your deck.");
    }
  }

  async function signOut() {
    await api.signOut();
    user = null;
    prefs = null;
    swipes = [];
    listings = [];
    view = 'discover';
  }

  let likes = $derived(swipes.filter((s) => s.direction === 'like'));
  let passes = $derived(swipes.filter((s) => s.direction === 'pass').length);
  let matchedIds = $derived(new Set(likes.map((s) => s.listing_id)));
  let matches = $derived(listings.filter((l) => matchedIds.has(l.id)));

  let deck = $derived.by(() => {
    if (!prefs) return [];
    const seen = new Set(swipes.map((s) => s.listing_id));
    return listings.filter((listing) => {
      if (seen.has(listing.id)) return false;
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
      <MatchesScreen {matches} onunmatch={unmatch} ondiscover={() => (view = 'discover')} />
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

  @media (min-width: 900px) {
    .toast { bottom: 2.5rem; }
  }
</style>
