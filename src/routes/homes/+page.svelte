<script>
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import ListingTable from '#lib/ListingTable.svelte';
  import { appState } from '#lib/state/app.svelte.js';

  let query = $state('');

  onMount(() => {
    appState.refreshSold().catch(() => {});
  });

  let listings = $derived(appState.listings.filter((home) => !appState.soldIds.has(home.id)));
  let filtered = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return listings;
    return listings.filter((home) =>
      [home.id, home.name, home.type, home.country, home.region, home.city]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  });

  let typeCount = $derived(new Set(listings.map((home) => home.type)).size);

  const ondiscover = () => goto('/');
  const onopen = (home) => goto(`/homes/${encodeURIComponent(home.id)}`);
</script>

<div class="homes">
  <header class="head">
    <div>
      <span class="pill">All homes</span>
      <h1>Every home on the market</h1>
      <p>
        {listings.length} homes · {typeCount} home types · sold homes drop off this list, so what you
        see is still available.
      </p>
    </div>
    <div class="head-actions">
      <button class="btn btn-primary" onclick={ondiscover}>Keep swiping</button>
    </div>
  </header>

  <div class="toolbar">
    <label class="search">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>
      <input
        type="search"
        bind:value={query}
        placeholder="Filter by id, title, city, country or type"
        aria-label="Filter listings"
      />
    </label>
    <span class="count">{filtered.length} shown</span>
  </div>

  {#if filtered.length === 0}
    <div class="empty">
      <h2>Nothing matches that filter.</h2>
      <p>{listings.length === 0 ? 'Every home has found its person.' : 'Try another city or home type.'}</p>
      {#if query}<button class="btn" onclick={() => (query = '')}>Clear filter</button>{/if}
    </div>
  {:else}
    <ListingTable homes={filtered} {onopen} />
  {/if}
</div>

<style>
  .homes {
    max-width: 1240px;
    margin: 0 auto;
    padding: clamp(1.2rem, 4vw, 2.4rem) clamp(1rem, 4vw, 1.5rem) 3rem;
    display: grid;
    gap: 1.2rem;
  }

  .head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .head h1 {
    font-size: clamp(1.9rem, 4vw, 2.6rem);
    margin: 0.65rem 0 0.4rem;
  }
  .head p { color: var(--muted); font-size: 0.88rem; line-height: 1.55; max-width: 60ch; }
  .head-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
  .head .btn { font-size: 0.85rem; padding: 0.65rem 1.1rem; }

  .toolbar {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    flex-wrap: wrap;
  }
  .search {
    flex: 1;
    min-width: 15rem;
    display: flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.6rem 0.95rem;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 999px;
  }
  .search svg {
    width: 1.05rem;
    height: 1.05rem;
    fill: none;
    stroke: var(--muted);
    stroke-width: 2;
    stroke-linecap: round;
    flex: none;
  }
  .search input {
    flex: 1;
    border: 0;
    outline: none;
    background: transparent;
    font-size: 0.88rem;
    min-width: 0;
  }
  .count { font-size: 0.78rem; color: var(--muted); }

  .empty {
    display: grid;
    justify-items: center;
    gap: 0.6rem;
    text-align: center;
    padding: 3rem 1rem;
    background: var(--card);
    border: 1px dashed var(--line);
    border-radius: var(--r-xl);
  }
  .empty h2 { font-size: 1.5rem; }
  .empty p { color: var(--muted); font-size: 0.88rem; }
</style>
