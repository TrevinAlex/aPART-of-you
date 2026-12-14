<script>
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import Dropdown from '#lib/Dropdown.svelte';
  import ListingTable from '#lib/ListingTable.svelte';
  import { api } from '#lib/api.js';
  import { countries, propertyTypes } from '#lib/listings.js';
  import { appState } from '#lib/state/app.svelte.js';

  let query = $state('');
  let editing = $state(null);
  let draft = $state(null);
  let deleting = $state(null);
  let saving = $state(false);
  let confirmBusy = $state(false);
  let refreshing = $state(false);
  let formError = $state('');
  let confirmingUpdate = $state(false);
  let audience = $state([]);
  let audienceBusy = $state(false);
  let requests = $state([]);
  let requestsBusy = $state(false);
  let deciding = $state('');

  onMount(() => {
    appState.refreshSold().catch(() => {});
    loadRequests();
  });

  let listings = $derived(appState.listings.filter((home) => !appState.soldIds.has(home.id)));
  let filtered = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return listings;
    return listings.filter((home) =>
      [home.id, home.name, home.type, home.country, home.region, home.city, home.buildingId]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  });

  let typeCount = $derived(new Set(listings.map((home) => home.type)).size);
  let countryOptions = $derived.by(() => {
    const set = new Set([
      ...countries,
      ...appState.listings.map((home) => home.country).filter(Boolean)
    ]);
    if (draft?.country) set.add(draft.country);
    return [...set].sort();
  });

  async function signOut() {
    await appState.signOut();
    await goto('/auth');
  }

  async function refresh() {
    refreshing = true;
    try {
      await appState.hydrate(appState.user.id);
      await loadRequests();
      appState.flash('Catalogue reloaded.');
    } catch (error) {
      appState.writeError = { kind: 'update', message: error.message || 'The catalogue could not be reloaded.' };
    }
    refreshing = false;
  }

  function startEdit(home) {
    formError = '';
    editing = home;
    draft = {
      type: home.type,
      country: home.country ?? '',
      region: home.region ?? '',
      city: home.city ?? '',
      price: home.price,
      bedrooms: home.bedrooms ?? 1,
      bathrooms: home.bathrooms ?? 1,
      rooms: home.rooms ?? 2,
      floor: home.floor ?? 1,
      floors: home.floors ?? 1,
      built: home.built ?? '',
      area: home.area ?? '',
      living: home.living ?? '',
      image: home.image ?? '',
      url: home.url ?? ''
    };
  }

  function problems() {
    const n = (value) => (value === '' || value == null ? NaN : Number(value));
    const list = [];
    if (!propertyTypes.includes(draft.type)) list.push('Pick a home type from the list.');
    if (!String(draft.country).trim()) list.push('A country is required.');
    if (!(n(draft.price) > 0)) list.push('The price must be above 0.');
    if (!(n(draft.area) > 0)) list.push('The total area must be above 0 m².');
    if (!(n(draft.floors) >= 1)) list.push('Total floors must be at least 1.');
    if (!(n(draft.floor) >= 1)) list.push('The floor must be at least 1.');
    if (n(draft.floor) > n(draft.floors)) list.push('The floor cannot be above the total floors.');
    if (!(n(draft.bedrooms) >= 1)) list.push('A home needs at least 1 bedroom.');
    if (!(n(draft.bathrooms) >= 1)) list.push('A home needs at least 1 bathroom.');
    if (!(n(draft.rooms) >= 1)) list.push('A home needs at least 1 room.');
    if (!String(draft.image).trim()) list.push('A photo URL is required.');
    return list;
  }

  /** Purchase requests waiting for a yes or a no. */
  async function loadRequests() {
    if (!appState.isAdmin) return;
    requestsBusy = true;
    try {
      requests = await api.getPurchaseRequests();
    } catch {
      requests = [];
    }
    requestsBusy = false;
  }

  const homeFor = (listingId) => appState.listings.find((home) => home.id === listingId);

  function reasonLabel(person) {
    if (person.reason === 'bought') return 'bought it';
    if (person.reason === 'asked') return 'asked to buy it';
    return 'saved it';
  }

  async function decide(request, approve) {
    const key = `${request.user_id}:${request.listing_id}`;
    deciding = key;
    try {
      const result = await api.decidePurchase(request.user_id, request.listing_id, approve);
      if (result === 'approved') {
        await appState.refreshSold();
        const home = homeFor(request.listing_id);
        appState.flash(`Approved — ${home?.name ?? request.listing_id} is sold.`);
      } else if (result === 'sold') {
        await appState.refreshSold();
        appState.writeError = {
          kind: 'update',
          message: 'Uh oh, someone else already owns that home.'
        };
      } else if (result === 'missing') {
        appState.flash('That request is gone.');
      } else {
        appState.flash('Request declined.');
      }
    } catch (error) {
      appState.writeError = {
        kind: 'update',
        message: error.message || 'The request was not updated.'
      };
    }
    deciding = '';
    await loadRequests();
  }

  /** People already attached to a listing, so the admin can warn them. */
  async function loadAudience(listingId) {
    audience = [];
    audienceBusy = true;
    try {
      audience = await api.getListingAudience(listingId);
    } catch {
      audience = [];
    }
    audienceBusy = false;
  }

  async function save(event) {
    event.preventDefault();
    const list = problems();
    if (list.length) {
      formError = list.join(' ');
      return;
    }
    formError = '';
    confirmingUpdate = true;
    await loadAudience(editing.id);
  }

  async function confirmUpdate() {
    saving = true;
    const ok = await appState.updateHouse(editing, { ...draft });
    saving = false;
    if (ok) {
      confirmingUpdate = false;
      editing = null;
    }
  }

  function startDelete(home) {
    deleting = home;
    loadAudience(home.id);
  }

  async function confirmDelete() {
    confirmBusy = true;
    const ok = await appState.removeHouse(deleting);
    confirmBusy = false;
    if (ok) deleting = null;
  }
</script>

<div class="admin">
  <header class="head">
    <div>
      <h1>Listing catalogue</h1>
      <p>
        {#if appState.user && appState.isAdmin}
          {listings.length} listings · {typeCount} home types · edits and deletes are written straight
          to Supabase.
        {:else}
          Sign in with an admin account to manage the catalogue.
        {/if}
      </p>
    </div>
    <div class="head-actions">
      {#if appState.user && appState.isAdmin}
        <button class="btn" onclick={refresh} disabled={refreshing}>
          {refreshing ? 'Reloading…' : 'Reload'}
        </button>
        <button class="btn btn-ghost" onclick={signOut}>Sign out</button>
      {/if}
    </div>
  </header>

  {#if !appState.user}
    <div class="login">
      <span class="pill">Admin</span>
      <h2>Sign in first.</h2>
      <p>Admins sign in from the landing page with the admin account.</p>
      <a class="btn btn-primary" href="/auth">Go to sign in</a>
    </div>
  {:else if !appState.isAdmin}
    <div class="login">
      <span class="pill">Not allowed</span>
      <h2>{appState.user.email} is not an admin.</h2>
      <p>
        This account can use the app but not the catalogue console. Promote it in Supabase with
        <code>update profiles set is_admin = true</code>, or sign in with an admin account.
      </p>
      <div class="head-actions">
        <button class="btn" onclick={signOut}>Sign out</button>
      </div>
    </div>
  {:else}
    {#if requests.length > 0}
      <section class="requests" aria-label="Purchase requests">
        <header class="requests-head">
          <div>
            <span class="pill">Needs your yes</span>
            <h2>{requests.length} {requests.length === 1 ? 'purchase' : 'purchases'} waiting</h2>
            <p>A home is only sold after you confirm it.</p>
          </div>
          <button class="btn btn-ghost" onclick={loadRequests} disabled={requestsBusy}>
            {requestsBusy ? 'Checking…' : 'Refresh'}
          </button>
        </header>
        <ul>
          {#each requests as request (request.user_id + request.listing_id)}
            {@const home = homeFor(request.listing_id)}
            {@const key = `${request.user_id}:${request.listing_id}`}
            <li>
              <div class="who">
                <strong>{home?.name ?? request.listing_id}</strong>
                <span class="sub">{request.email}</span>
              </div>
              <div class="row-actions">
                <button class="btn btn-primary small" onclick={() => decide(request, true)} disabled={deciding === key}>
                  {deciding === key ? 'Saving…' : 'Confirm'}
                </button>
                <button class="btn btn-ghost small" onclick={() => decide(request, false)} disabled={deciding === key}>
                  Decline
                </button>
              </div>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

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
        <p>{listings.length === 0 ? 'The catalogue is empty.' : 'Try another id, city or home type.'}</p>
        {#if query}<button class="btn" onclick={() => (query = '')}>Clear filter</button>{/if}
      </div>
    {:else}
      <ListingTable
        homes={filtered}
        onedit={startEdit}
        ondelete={startDelete}
      />
    {/if}
  {/if}
</div>

{#if editing && draft}
  <div class="modal-backdrop" role="presentation">
    <form class="sheet" onsubmit={save} aria-label={`Edit ${editing.id}`}>
      <header class="sheet-head">
        <div>
          <span class="pill">Edit listing</span>
          <h2>{editing.name}</h2>
          <p class="sub">{editing.id} · {editing.buildingId} / {editing.propertyId}</p>
        </div>
        <button class="btn btn-ghost" type="button" onclick={() => (editing = null)}>Close</button>
      </header>

      <div class="grid">
        <div class="field">
          <span>Home type</span>
          <Dropdown bind:value={draft.type} options={propertyTypes} label="Home type" />
        </div>
        <label class="field">
          <span>Price (USD)</span>
          <input type="number" min="1" step="1" bind:value={draft.price} />
        </label>
        <div class="field">
          <span>Country</span>
          <Dropdown bind:value={draft.country} options={countryOptions} label="Country" />
        </div>
        <label class="field">
          <span>Region</span>
          <input type="text" bind:value={draft.region} />
        </label>
        <label class="field">
          <span>City</span>
          <input type="text" bind:value={draft.city} />
        </label>
        <label class="field">
          <span>Build year</span>
          <input type="number" min="1800" step="1" bind:value={draft.built} />
        </label>
        <label class="field">
          <span>Bedrooms</span>
          <input type="number" min="1" step="1" bind:value={draft.bedrooms} />
        </label>
        <label class="field">
          <span>Bathrooms</span>
          <input type="number" min="1" step="1" bind:value={draft.bathrooms} />
        </label>
        <label class="field">
          <span>Rooms</span>
          <input type="number" min="1" step="1" bind:value={draft.rooms} />
        </label>
        <label class="field">
          <span>Floor</span>
          <input type="number" min="1" step="1" bind:value={draft.floor} />
        </label>
        <label class="field">
          <span>Total floors</span>
          <input type="number" min="1" step="1" bind:value={draft.floors} />
        </label>
        <label class="field">
          <span>Total area (m²)</span>
          <input type="number" min="1" step="1" bind:value={draft.area} />
        </label>
        <label class="field">
          <span>Living area (m²)</span>
          <input type="number" min="1" step="1" bind:value={draft.living} placeholder="same as total" />
        </label>
        <label class="field wide">
          <span>Photo URL</span>
          <input type="url" bind:value={draft.image} placeholder="https://…" />
        </label>
        <label class="field wide">
          <span>Listing URL</span>
          <input type="url" bind:value={draft.url} placeholder="https://…" />
        </label>
      </div>

      {#if formError}<p class="err">{formError}</p>{/if}

      <div class="sheet-actions">
        <button class="btn btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        <button class="btn btn-ghost" type="button" onclick={() => (editing = null)}>Cancel</button>
      </div>
    </form>
  </div>
{/if}

{#if deleting}
  <div class="modal-backdrop" role="presentation">
    <div class="sheet confirm" role="alertdialog" aria-modal="true" aria-labelledby="delete-title">
      <span class="pill">Delete listing</span>
      <h2 id="delete-title">Remove {deleting.name}?</h2>
      <p>
        This deletes {deleting.id}, its unit and its swipes and purchases. The building goes too when
        no other unit is left in it. Anyone who saved or bought it loses it for good. This cannot be
        undone.
      </p>
      {#if audienceBusy}
        <p class="note">Checking who is attached to this home…</p>
      {:else if audience.length}
        <div class="audience">
          <p class="audience-head">Affected — let them know before you delete:</p>
          <ul>
            {#each audience as person}
              <li>
                <span class="mail">{person.email}</span>
                <span class="reason" class:bought={person.reason !== 'saved'}>
                  {reasonLabel(person)}
                </span>
              </li>
            {/each}
          </ul>
        </div>
      {:else}
        <p class="note">Nobody has saved or bought this home, so there is no one to inform.</p>
      {/if}
      <div class="sheet-actions">
        <button
          class="btn btn-primary danger-solid"
          onclick={confirmDelete}
          disabled={confirmBusy || audienceBusy}
        >
          {confirmBusy ? 'Deleting…' : 'Delete listing'}
        </button>
        <button class="btn btn-ghost" onclick={() => (deleting = null)} disabled={confirmBusy}>
          Keep it
        </button>
      </div>
    </div>
  </div>
{/if}

{#if confirmingUpdate && editing}
  <div class="modal-backdrop stacked" role="presentation">
    <div class="sheet confirm" role="alertdialog" aria-modal="true" aria-labelledby="update-title">
      <span class="pill">Before you save</span>
      <h2 id="update-title">Update {editing.name}?</h2>
      <p>
        People who saved or bought this home will see the new details — a new price or address shows
        up in their matches without them being asked.
      </p>
      {#if audienceBusy}
        <p class="note">Checking who is attached to this home…</p>
      {:else if audience.length}
        <div class="audience">
          <p class="audience-head">
            Tell {audience.length === 1 ? 'this person' : `these ${audience.length} people`} before you
            continue:
          </p>
          <ul>
            {#each audience as person}
              <li>
                <span class="mail">{person.email}</span>
                <span class="reason" class:bought={person.reason !== 'saved'}>
                  {reasonLabel(person)}
                </span>
              </li>
            {/each}
          </ul>
        </div>
      {:else}
        <p class="note">Nobody has saved or bought this home, so there is no one to inform.</p>
      {/if}
      <div class="sheet-actions">
        <button class="btn btn-primary" onclick={confirmUpdate} disabled={saving || audienceBusy}>
          {saving ? 'Saving…' : 'Save and continue'}
        </button>
        <button class="btn btn-ghost" onclick={() => (confirmingUpdate = false)} disabled={saving}>
          Go back
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .admin {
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
  .head .btn { font-size: 0.82rem; padding: 0.6rem 1rem; }

  .login {
    width: min(460px, 100%);
    display: grid;
    gap: 0.9rem;
    justify-items: start;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-xl);
    padding: clamp(1.3rem, 3vw, 2rem);
    box-shadow: var(--shadow-lg);
  }
  .login h2 { font-size: 1.7rem; }
  .login p { color: var(--muted); font-size: 0.88rem; line-height: 1.55; }
  .login .btn-primary { width: 100%; margin-top: 0.2rem; }
  .login code {
    font-size: 0.82em;
    background: rgba(36, 26, 32, 0.07);
    padding: 0.1rem 0.3rem;
    border-radius: 5px;
  }

  .requests {
    display: grid;
    gap: 0.8rem;
    background: var(--card);
    border: 1px solid rgba(196, 125, 5, 0.3);
    border-radius: var(--r-lg);
    padding: clamp(1rem, 2.5vw, 1.3rem);
    box-shadow: var(--shadow-lg);
  }
  .requests-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.8rem;
    flex-wrap: wrap;
  }
  .requests-head h2 { font-size: 1.3rem; margin: 0.45rem 0 0.15rem; }
  .requests-head p { font-size: 0.82rem; color: var(--muted); }
  .requests ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.45rem; }
  .requests li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.7rem;
    flex-wrap: wrap;
    padding: 0.6rem 0.75rem;
    border-radius: var(--r-md);
    background: rgba(255, 176, 61, 0.08);
    border: 1px solid rgba(196, 125, 5, 0.18);
  }
  .requests .who { display: grid; gap: 0.1rem; min-width: 12rem; }
  .requests .who strong { font-size: 0.86rem; }
  .requests .row-actions { display: flex; gap: 0.35rem; }
  .requests .btn.small { font-size: 0.76rem; padding: 0.45rem 0.8rem; }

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

  .sub { display: block; font-size: 0.7rem; color: var(--muted); margin-top: 0.1rem; }

  .modal-backdrop.stacked { z-index: 60; }

  .audience {
    display: grid;
    gap: 0.45rem;
    width: 100%;
    padding: 0.8rem 0.9rem;
    border-radius: var(--r-md);
    background: rgba(255, 63, 108, 0.07);
    border: 1px solid rgba(255, 63, 108, 0.2);
  }
  .audience-head { font-size: 0.8rem; color: #8a2340; font-weight: 600; }
  .audience ul { display: grid; gap: 0.35rem; margin: 0; padding: 0; list-style: none; }
  .audience li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    flex-wrap: wrap;
  }
  .audience .mail {
    font-size: 0.82rem;
    font-weight: 600;
    word-break: break-all;
  }
  .audience .reason {
    font-size: 0.68rem;
    font-weight: 600;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: var(--muted);
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.7);
    border-radius: 999px;
    padding: 0.15rem 0.5rem;
    white-space: nowrap;
  }
  .audience .reason.bought { color: #8a2340; border-color: rgba(255, 63, 108, 0.3); }

  .danger-solid { background: #b31f45; color: #fff; border-color: transparent; }
  .danger-solid:hover { box-shadow: 0 16px 30px -16px rgba(179, 31, 69, 0.8); }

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

  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 55;
    display: grid;
    place-items: center;
    padding: 1.1rem;
    background: rgba(32, 18, 26, 0.48);
    backdrop-filter: blur(3px);
    overflow: auto;
  }
  .sheet {
    width: min(760px, 100%);
    max-height: calc(100dvh - 2.2rem);
    overflow: auto;
    display: grid;
    gap: 1.1rem;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-lg);
    padding: clamp(1.1rem, 3vw, 1.7rem);
    box-shadow: var(--shadow-lg);
  }
  .sheet.confirm { width: min(440px, 100%); justify-items: start; }
  .sheet-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .sheet-head h2 { font-size: 1.5rem; margin: 0.5rem 0 0.2rem; }
  .confirm h2 { font-size: 1.5rem; }
  .confirm p { color: var(--muted); font-size: 0.88rem; line-height: 1.55; }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 0.8rem;
  }
  .grid .wide { grid-column: 1 / -1; }
  .field > span {
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .field input { padding: 0.7rem 0.85rem; font-size: 0.88rem; }

  .sheet-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
  .sheet-actions .btn-primary { min-width: 11rem; }

  @media (max-width: 640px) {
    .head-actions { width: 100%; }
  }
</style>
