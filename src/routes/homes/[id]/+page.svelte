<script>
  import { page } from '$app/state';
  import { describe, formatPrice } from '#lib/listings.js';
  import { appState } from '#lib/state/app.svelte.js';

  let id = $derived(decodeURIComponent(page.params.id ?? ''));
  let home = $derived(appState.listings.find((listing) => listing.id === id) ?? null);
  let saved = $derived(home ? appState.matchedIds.has(home.id) : false);

  async function toggleSave() {
    if (!home) return;
    if (saved) {
      await appState.unmatch(home.id);
    } else {
      await appState.handleSwipe(home.id, 'like');
    }
  }

  function label(value, one, many) {
    if (value == null) return null;
    return `${value} ${value === 1 ? one : many}`;
  }

  function facts(listing) {
    return [
      ['Bedrooms', label(listing.bedrooms, 'bedroom', 'bedrooms') ?? '—'],
      ['Bathrooms', label(listing.bathrooms, 'bathroom', 'bathrooms') ?? '—'],
      ['Rooms', listing.rooms ?? '—'],
      [
        'Living space',
        listing.living ? `${listing.living} m²` : listing.area ? `${listing.area} m²` : '—'
      ],
      ['Floor', listing.floor != null ? `${listing.floor} / ${listing.floors ?? '—'}` : '—'],
      ['Built', listing.built ?? '—']
    ];
  }
</script>

<div class="detail">
  <a class="back" href="/homes">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
    All homes
  </a>

  {#if home}
    <article class="card">
      <div class="photo">
        <img src={home.image} alt={`${home.name}, ${home.place}`} />
        <div class="scrim"></div>
        <div class="overlay">
          <span class="kind">{home.type}</span>
          <h1>{home.name}</h1>
          <p>{home.city ? `${home.city} · ${home.country}` : home.country}</p>
        </div>
      </div>

      <div class="details">
        <div class="price-row">
          <div>
            <span class="price">{formatPrice(home.price)}</span>
            <span class="price-note">asking price</span>
          </div>
          <span class="ref">{home.id}</span>
        </div>

        <dl class="facts">
          {#each facts(home) as [term, value]}
            <div>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          {/each}
        </dl>

        <div class="about">
          <h2>About this home</h2>
          <p>{describe(home)}</p>
        </div>

        <div class="where">
          <span>{home.region ?? home.country}</span>
          <span>Building {home.buildingId} · Unit {home.propertyId}</span>
        </div>

        <div class="foot">
          <button
            class="btn save"
            class:saved
            onclick={toggleSave}
            aria-pressed={saved}
            title={saved ? 'Remove from matches' : 'Save this home to your matches'}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"
              ><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9Z" /></svg
            >
            {saved ? 'Saved to matches' : 'Save this home'}
          </button>
          {#if home.url}
            <a class="btn btn-ghost" href={home.url} target="_blank" rel="noreferrer noopener">
              View original listing
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg>
            </a>
          {/if}
          <span class="source">Data &amp; photos: realting.com</span>
        </div>
      </div>
    </article>
  {:else}
    <div class="missing">
      <span class="pill">Not found</span>
      <h1>That home is not in the catalogue.</h1>
      <p>It may have been sold or removed since this link was made.</p>
      <a class="btn btn-primary" href="/homes">Back to all homes</a>
    </div>
  {/if}
</div>

<style>
  .detail {
    max-width: 1100px;
    margin: 0 auto;
    padding: clamp(1.1rem, 3vw, 2rem) clamp(1rem, 3vw, 1.75rem) 2.5rem;
    display: grid;
    gap: 0.9rem;
  }

  .back {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--muted);
    text-decoration: none;
    padding: 0.45rem 0.85rem 0.45rem 0.6rem;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.7);
    transition: 0.15s;
  }
  .back:hover { color: var(--ink); box-shadow: var(--shadow-sm); }
  .back svg {
    width: 1rem;
    height: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .card {
    display: grid;
    grid-template-columns: 1.02fr 1fr;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 26px 60px -34px rgba(63, 20, 42, 0.55);
    min-height: clamp(430px, 60vh, 560px);
  }

  .photo { position: relative; background: #ddd4cc; min-height: 0; }
  .photo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to top,
      rgba(20, 10, 16, 0.86) 0%,
      rgba(20, 10, 16, 0.25) 40%,
      rgba(20, 10, 16, 0) 65%
    );
  }

  .overlay {
    position: absolute;
    inset: auto 0 0 0;
    padding: 1.15rem 1.25rem 1.25rem;
    color: #fff;
    display: grid;
    gap: 0.3rem;
  }
  .kind {
    justify-self: start;
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 0.22rem 0.55rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.18);
    border: 1px solid rgba(255, 255, 255, 0.28);
    backdrop-filter: blur(6px);
  }
  .overlay h1 {
    font-size: clamp(1.4rem, 2.4vw, 1.85rem);
    line-height: 1.06;
    text-shadow: 0 2px 18px rgba(0, 0, 0, 0.35);
  }
  .overlay p { font-size: 0.78rem; color: rgba(255, 255, 255, 0.82); }

  .details {
    padding: 1.35rem 1.5rem 1.4rem;
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    min-height: 0;
    overflow: auto;
  }

  .price-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
  }
  .price {
    display: block;
    font-family: 'Fraunces', Georgia, serif;
    font-size: clamp(1.5rem, 2.4vw, 1.9rem);
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1;
  }
  .price-note {
    display: block;
    font-size: 0.66rem;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--muted);
    padding-top: 0.3rem;
  }
  .ref {
    font-size: 0.66rem;
    letter-spacing: 0.06em;
    color: var(--muted);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 0.2rem 0.5rem;
  }

  .facts {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.7rem 0.5rem;
    margin: 0;
    padding: 0.85rem 0;
    border-block: 1px solid var(--line);
  }
  .facts div { min-width: 0; }
  .facts dt {
    font-size: 0.6rem;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--muted);
    margin-bottom: 0.15rem;
  }
  .facts dd {
    margin: 0;
    font-size: 0.85rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .about h2 {
    font-family: 'Inter', sans-serif;
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
    margin-bottom: 0.3rem;
  }
  .about p { font-size: 0.84rem; line-height: 1.55; color: #5c4c54; }

  .where {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem 0.9rem;
    font-size: 0.68rem;
    color: var(--muted);
    margin-top: auto;
  }

  .foot {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex-wrap: wrap;
    padding-top: 0.15rem;
  }
  .foot .btn { font-size: 0.8rem; padding: 0.6rem 0.95rem; text-decoration: none; }
  .foot .btn svg {
    width: 0.95rem;
    height: 0.95rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .save {
    background: var(--grad);
    color: #fff;
    border-color: transparent;
    box-shadow: 0 14px 30px -16px rgba(255, 63, 108, 0.85);
  }
  .save:hover { box-shadow: 0 18px 34px -14px rgba(255, 63, 108, 0.9); }
  .save svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .save.saved {
    background: #fff;
    color: var(--ink);
    border-color: var(--line);
    box-shadow: none;
  }
  .save.saved svg { fill: var(--rose); stroke: var(--rose); }

  .source { font-size: 0.64rem; color: var(--muted); }

  .missing {
    display: grid;
    justify-items: start;
    gap: 0.8rem;
    background: var(--card);
    border: 1px dashed var(--line);
    border-radius: var(--r-xl);
    padding: clamp(1.4rem, 4vw, 2.4rem);
  }
  .missing h1 { font-size: clamp(1.5rem, 3vw, 2rem); }
  .missing p { color: var(--muted); font-size: 0.9rem; }
  .missing .btn { text-decoration: none; }

  @media (max-width: 860px) {
    .card { grid-template-columns: 1fr; min-height: 0; }
    .photo { aspect-ratio: 4 / 3; }
    .details { padding: 1.1rem 1.15rem 1.2rem; overflow: visible; }
  }

  @media (max-width: 420px) {
    .facts { grid-template-columns: repeat(2, 1fr); }
  }
</style>
