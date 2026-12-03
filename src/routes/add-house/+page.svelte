<script>
  import { goto } from '$app/navigation';
  import { PHOTO_LIMIT, propertyTypes } from '#lib/listings.js';
  import { appState } from '#lib/state/app.svelte.js';

  const oncancel = () => goto('/');

  let type = $state('Apartment');
  let country = $state('');
  let region = $state('');
  let city = $state('');
  let price = $state('');
  let bedrooms = $state(1);
  let bathrooms = $state(1);
  let rooms = $state(2);
  let floor = $state(1);
  let floors = $state(1);
  let built = $state('');
  let area = $state('');
  let living = $state('');
  let photo = $state(null);
  let preview = $state('');
  let url = $state('');
  let saving = $state(false);

  const limitLabel = `${Math.round(PHOTO_LIMIT / 1024 / 1024)} MB`;
  let fileSize = $derived(photo ? `${Math.max(1, Math.round(photo.size / 1024))} KB` : '');

  function pickPhoto(event) {
    photo = event.currentTarget.files?.[0] ?? null;
    if (preview) URL.revokeObjectURL(preview);
    preview = photo ? URL.createObjectURL(photo) : '';
  }

  async function submit(event) {
    event.preventDefault();
    saving = true;
    const ok = await appState.addHouse({
      type,
      country: country.trim(),
      region: region.trim(),
      city: city.trim(),
      price,
      bedrooms,
      bathrooms,
      rooms,
      floor,
      floors,
      built,
      area,
      living,
      photo,
      url: url.trim()
    });
    saving = false;
    if (ok) await goto('/');
  }
</script>


<div class="wrap">
  <form class="add" onsubmit={submit}>
    <div class="head">
      <span class="pill">Add home</span>
      <h1>Put a home on the market</h1>
      <p>
        This writes one building, one unit and one listing. Anything the database refuses is rolled
        back, so the catalogue never keeps half a home.
      </p>
    </div>

    <section class="block">
      <div class="block-head"><span class="num">01</span><h2>What it is</h2></div>
      <div class="chips">
        {#each propertyTypes as kind}
          <button
            type="button"
            class="chip"
            class:active={type === kind}
            aria-pressed={type === kind}
            onclick={() => (type = kind)}>{kind}</button
          >
        {/each}
      </div>
      <div class="grid">
        <label class="field">
          <span>Total area (m²)</span>
          <input type="number" min="1" step="1" bind:value={area} placeholder="e.g. 84" />
        </label>
        <label class="field">
          <span>Living area (m²)</span>
          <input type="number" min="1" step="1" bind:value={living} placeholder="same as total" />
        </label>
        <label class="field">
          <span>Bedrooms</span>
          <input type="number" min="1" step="1" bind:value={bedrooms} />
        </label>
        <label class="field">
          <span>Bathrooms</span>
          <input type="number" min="1" step="1" bind:value={bathrooms} />
        </label>
        <label class="field">
          <span>Rooms (incl. living room)</span>
          <input type="number" min="1" step="1" bind:value={rooms} />
        </label>
        <label class="field">
          <span>Build year</span>
          <input type="number" min="1800" step="1" bind:value={built} placeholder="e.g. 2019" />
        </label>
      </div>
    </section>

    <section class="block">
      <div class="block-head"><span class="num">02</span><h2>Where</h2></div>
      <div class="grid">
        <label class="field">
          <span>Country</span>
          <input type="text" bind:value={country} placeholder="e.g. Montenegro" />
        </label>
        <label class="field">
          <span>Region</span>
          <input type="text" bind:value={region} placeholder="e.g. Kotor Municipality" />
        </label>
        <label class="field">
          <span>City</span>
          <input type="text" bind:value={city} placeholder="e.g. Kotor" />
        </label>
      </div>
    </section>

    <section class="block">
      <div class="block-head"><span class="num">03</span><h2>Building &amp; price</h2></div>
      <div class="grid">
        <label class="field">
          <span>Floor</span>
          <input type="number" min="1" step="1" bind:value={floor} />
        </label>
        <label class="field">
          <span>Total floors</span>
          <input type="number" min="1" step="1" bind:value={floors} />
        </label>
        <label class="field">
          <span>Price (USD)</span>
          <input type="number" min="1" step="1" bind:value={price} placeholder="e.g. 210000" />
        </label>
      </div>
    </section>

    <section class="block">
      <div class="block-head">
        <span class="num">04</span><h2>Photo &amp; link</h2>
        <span class="hint">JPG, PNG or WebP · up to {limitLabel}</span>
      </div>

      <div class="photo-field">
        <input
          id="home-photo"
          class="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onchange={pickPhoto}
        />
        {#if preview}
          <img class="preview" src={preview} alt="The photo you chose for this home" />
          <div class="file-meta">
            <span class="name">{photo?.name}</span>
            <span>{fileSize}</span>
            <label class="btn btn-ghost replace" for="home-photo">Replace photo</label>
          </div>
        {:else}
          <label class="drop" for="home-photo">
            <strong>Choose a photo</strong>
            <span>Every home needs one · {limitLabel} max</span>
          </label>
        {/if}
      </div>

      <div class="grid">
        <label class="field">
          <span>Listing URL (optional)</span>
          <input type="url" bind:value={url} placeholder="https://…" />
        </label>
      </div>
    </section>

    <div class="actions">
      <button class="btn btn-primary" type="submit" disabled={saving}>
        {saving ? 'Adding…' : 'Add home'}
      </button>
      <button class="btn btn-ghost" type="button" onclick={oncancel}>Cancel</button>
    </div>
  </form>
</div>

<style>
  .wrap {
    max-width: 820px;
    margin: 0 auto;
    padding: clamp(1.2rem, 4vw, 2.5rem) clamp(1rem, 4vw, 1.5rem) 3rem;
  }

  .add {
    display: grid;
    gap: 1.5rem;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-xl);
    padding: clamp(1.3rem, 3.5vw, 2.4rem);
    box-shadow: var(--shadow-lg);
  }

  .head h1 {
    font-size: clamp(1.8rem, 4vw, 2.4rem);
    margin: 0.75rem 0 0.5rem;
  }
  .head p { color: var(--muted); font-size: 0.9rem; line-height: 1.6; max-width: 54ch; }

  .block {
    display: grid;
    gap: 0.85rem;
    padding-top: 1.3rem;
    border-top: 1px solid var(--line);
  }
  .block-head { display: flex; align-items: baseline; gap: 0.6rem; flex-wrap: wrap; }
  .num {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 0.72rem;
    color: var(--muted);
    letter-spacing: 0.06em;
  }
  .block-head h2 { font-size: 1.1rem; }

  .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 0.85rem;
  }

  .field span {
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--muted);
    text-transform: uppercase;
  }

  .hint { margin-left: auto; font-size: 0.72rem; color: var(--muted); }

  .photo-field { display: grid; gap: 0.6rem; }
  .file {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
    border: 0;
  }
  .drop {
    display: grid;
    justify-items: center;
    gap: 0.2rem;
    padding: 1.6rem 1rem;
    border: 1px dashed rgba(36, 26, 32, 0.28);
    border-radius: var(--r-md);
    background: rgba(255, 255, 255, 0.6);
    text-align: center;
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
  }
  .drop:hover, .drop:focus-within {
    border-color: rgba(255, 63, 108, 0.55);
    background: rgba(255, 63, 108, 0.05);
  }
  .drop strong { font-size: 0.9rem; }
  .drop span { font-size: 0.76rem; color: var(--muted); }

  .preview {
    width: 100%;
    max-height: 240px;
    object-fit: cover;
    border-radius: var(--r-md);
    border: 1px solid var(--line);
    display: block;
  }
  .file-meta {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex-wrap: wrap;
    font-size: 0.76rem;
    color: var(--muted);
  }
  .file-meta .name {
    max-width: 22ch;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--ink);
    font-weight: 500;
  }
  .replace { font-size: 0.76rem; padding: 0.35rem 0.7rem; cursor: pointer; }

  .actions { display: flex; gap: 0.6rem; flex-wrap: wrap; align-items: center; }
  .actions .btn-primary { flex: 1; min-width: 11rem; }
</style>
