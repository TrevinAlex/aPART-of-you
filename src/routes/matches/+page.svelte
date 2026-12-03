<script>
  import { goto } from '$app/navigation';
  import { formatPrice } from '#lib/listings.js';
  import { appState } from '#lib/state/app.svelte.js';

  let matches = $derived(appState.matches);
  let bought = $derived(appState.boughtIds);

  const onbuy = (home) => appState.buy(home);
  const onunmatch = (id) => appState.unmatch(id);
  const ondiscover = () => goto('/');

  function meta(home) {
    const bits = [];
    if (home.bedrooms != null) bits.push(`${home.bedrooms} bed`);
    if (home.bathrooms != null) bits.push(`${home.bathrooms} bath`);
    if (home.living || home.area) bits.push(`${home.living ?? home.area} m²`);
    bits.push(home.type);
    return bits.join(' · ');
  }
</script>



<div class="matches">
  <header class="head">
    <div>
      <span class="pill">Your shortlist</span>
      <h1>{matches.length === 0 ? 'No matches yet' : "It's a match."}</h1>
      <p>
        {matches.length === 0
          ? 'Homes you save in the deck land here, so you can compare them side by side.'
          : `${matches.length} ${matches.length === 1 ? 'home' : 'homes'} you'd happily live in.`}
      </p>
    </div>
    {#if matches.length > 0}
      <button class="btn btn-primary" onclick={ondiscover}>Keep swiping</button>
    {/if}
  </header>

  {#if matches.length > 0}
    <div class="grid">
      {#each matches as home (home.id)}
        <article class="match">
          <a class="pic" href={home.url} target="_blank" rel="noreferrer noopener">
            <img src={home.image} alt={`${home.name} in ${home.place}`} loading="lazy" />
            <span class="badge">{formatPrice(home.price)}</span>
          </a>
          <div class="body">
            <h2>{home.name}</h2>
            <p class="where">
              {home.city ? `${home.city}, ${home.country}` : home.country}
            </p>
            <p class="meta">{meta(home)}</p>
            <div class="foot">
              {#if bought.has(home.id)}
                <span class="bought" title="Bought homes never come back in the deck">Bought</span>
              {:else}
                <button class="btn btn-primary buy" onclick={() => onbuy(home)}>Buy</button>
              {/if}
              <a class="btn btn-ghost open" href={home.url} target="_blank" rel="noreferrer noopener">
                View listing ↗
              </a>
              <button class="btn btn-ghost remove" onclick={() => onunmatch(home.id)}>
                Remove
              </button>
            </div>
          </div>
        </article>
      {/each}
    </div>
  {:else}
    <div class="empty">
      <div class="hearts" aria-hidden="true">
        <span>♡</span><span>♡</span><span>♡</span>
      </div>
      <h2>Swipe right on something.</h2>
      <p>Every home you save becomes a match. Then this page turns into your shortlist.</p>
      <button class="btn btn-primary" onclick={ondiscover}>Start discovering</button>
    </div>
  {/if}
</div>

<style>
  .matches {
    max-width: 1040px;
    margin: 0 auto;
    padding: clamp(1.2rem, 4vw, 2.4rem) clamp(1rem, 4vw, 1.5rem) 3rem;
    display: grid;
    gap: 1.8rem;
  }

  .head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .head h1 {
    font-size: clamp(1.9rem, 4.5vw, 2.6rem);
    margin: 0.65rem 0 0.45rem;
  }
  .head p { color: var(--muted); font-size: 0.9rem; max-width: 46ch; line-height: 1.55; }
  .head .btn { font-size: 0.85rem; padding: 0.7rem 1.1rem; }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 1.2rem;
  }

  .match {
    display: grid;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-lg);
    overflow: hidden;
    box-shadow: 0 14px 34px -26px rgba(63, 20, 42, 0.7);
    transition: transform 0.2s, box-shadow 0.2s;
  }
  .match:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }

  .pic { position: relative; aspect-ratio: 4 / 3; background: #e7dfd6; display: block; }
  .pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .badge {
    position: absolute;
    bottom: 0.75rem;
    left: 0.75rem;
    background: rgba(255, 255, 255, 0.94);
    color: var(--ink);
    font-size: 0.76rem;
    font-weight: 700;
    padding: 0.32rem 0.6rem;
    border-radius: 999px;
    font-variant-numeric: tabular-nums;
  }

  .body { padding: 1rem 1.1rem 1.05rem; display: grid; gap: 0.25rem; }
  .body h2 { font-size: 1.2rem; }
  .where { font-size: 0.8rem; color: var(--muted); }
  .meta { font-size: 0.74rem; color: var(--muted); }

  .foot { display: flex; flex-wrap: wrap; align-items: center; gap: 0.2rem; padding-top: 0.6rem; margin-left: -0.6rem; }
  .buy { font-size: 0.76rem; padding: 0.45rem 0.9rem; }
  .bought {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.28rem 0.65rem;
    border-radius: 999px;
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #147a4a;
    background: rgba(20, 122, 74, 0.1);
    border: 1px solid rgba(20, 122, 74, 0.24);
  }
  .open,
  .remove { font-size: 0.76rem; padding: 0.45rem 0.6rem; color: var(--muted); }
  .open:hover { color: var(--ink); }
  .remove:hover { color: #b31f45; background: rgba(255, 63, 108, 0.07); }

  .empty {
    display: grid;
    justify-items: center;
    gap: 0.85rem;
    text-align: center;
    padding: clamp(2.5rem, 9vh, 5rem) 1rem;
    background: rgba(255, 253, 250, 0.65);
    border: 1px dashed var(--line);
    border-radius: var(--r-xl);
  }
  .hearts { display: flex; gap: 0.4rem; font-size: 1.8rem; color: rgba(255, 63, 108, 0.5); }
  .hearts span:nth-child(2) { transform: translateY(-6px) scale(1.15); color: var(--rose); }
  .empty h2 { font-size: 1.8rem; }
  .empty p { color: var(--muted); font-size: 0.9rem; max-width: 36ch; line-height: 1.6; }
</style>
