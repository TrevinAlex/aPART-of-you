<script>
  import { goto } from '$app/navigation';
  import { isLive } from '#lib/api.js';
  import { describe, formatPrice } from '#lib/listings.js';
  import { appState } from '#lib/state/app.svelte.js';

  let deck = $derived(appState.deck);
  let prefs = $derived(appState.prefs);
  let likes = $derived(appState.likes.length);
  let passes = $derived(appState.passes);

  const onedit = () => goto('/preferences');
  const onmatches = () => goto('/matches');
  const onreset = () => appState.resetDeck();
  const onswipe = (id, direction) => appState.handleSwipe(id, direction);

  let x = $state(0);
  let y = $state(0);
  let dragging = $state(false);
  let exiting = $state(null);
  let snap = $state(false);
  let start = { x: 0, y: 0 };

  const threshold = 120;

  let top = $derived(deck[0]);
  let next = $derived(deck[1]);
  let third = $derived(deck[2]);

  let transform = $derived(
    exiting
      ? `translate(${exiting === 'like' ? 120 : -120}%, 30px) rotate(${exiting === 'like' ? 14 : -14}deg)`
      : `translate(${x}px, ${y}px) rotate(${x * 0.02}deg)`
  );
  let transition = $derived(
    dragging || snap ? 'none' : 'transform .3s cubic-bezier(.2,.8,.25,1), opacity .3s ease'
  );
  let likeOpacity = $derived(Math.min(1, Math.max(0, x / threshold)));
  let passOpacity = $derived(Math.min(1, Math.max(0, -x / threshold)));

  function label(value, one, many) {
    if (value == null) return null;
    return `${value} ${value === 1 ? one : many}`;
  }

  function facts(home) {
    return [
      ['Bedrooms', label(home.bedrooms, 'bedroom', 'bedrooms') ?? '—'],
      ['Bathrooms', label(home.bathrooms, 'bathroom', 'bathrooms') ?? '—'],
      ['Rooms', home.rooms ?? '—'],
      [
        'Living space',
        home.living ? `${home.living} m²` : home.area ? `${home.area} m²` : '—'
      ],
      ['Floor', home.floor != null ? `${home.floor} / ${home.floors ?? '—'}` : '—'],
      ['Built', home.built ?? '—']
    ];
  }

  function down(event) {
    if (exiting || !top) return;
    dragging = true;
    start = { x: event.clientX - x, y: event.clientY - y };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function move(event) {
    if (!dragging) return;
    x = event.clientX - start.x;
    y = event.clientY - start.y;
  }

  function up() {
    if (!dragging) return;
    dragging = false;
    if (Math.abs(x) > threshold) {
      commit(x > 0 ? 'like' : 'pass');
    } else {
      x = 0;
      y = 0;
    }
  }

  function commit(direction) {
    if (!top || exiting) return;
    const id = top.id;
    exiting = direction;
    setTimeout(() => {
      snap = true;
      x = 0;
      y = 0;
      dragging = false;
      exiting = null;
      onswipe(id, direction);
      requestAnimationFrame(() => {
        snap = false;
      });
    }, 230);
  }

  $effect(() => {
    function onKey(event) {
      if (!deck.length) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (event.key === 'ArrowRight') commit('like');
      if (event.key === 'ArrowLeft') commit('pass');
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  let summary = $derived(
    prefs
      ? [
          prefs.country_name && prefs.country_name !== 'Any country' ? prefs.country_name : 'Anywhere',
          `${formatPrice(prefs.min_price)} – ${formatPrice(prefs.max_price)}`,
          prefs.min_bedrooms > 0 ? `${prefs.min_bedrooms}+ bed` : 'Any layout',
          prefs.types?.length ? prefs.types.join(' · ') : 'All types'
        ].join('  ·  ')
      : ''
  );
</script>

<!-- Keep the existing HTML markup and <style> block from DiscoverScreen.svelte below this line -->

<svelte:window onpointermove={move} onpointerup={up} onpointercancel={up} />

<div class="discover">
  <header class="head">
    <div>
      <span class="pill">Discover</span>
      <h1>Homes that fit you</h1>
      <p class="sub">{summary}</p>
    </div>
    <button class="btn" onclick={onedit}>Edit preferences</button>
  </header>

  <div class="ledger">
    <div class="bar">
      <span
        style="width: {Math.min(
          100,
          ((likes + passes) / Math.max(1, likes + passes + deck.length)) * 100
        )}%"
      ></span>
    </div>
    <div class="legend">
      <span>{deck.length} left in your deck</span>
      <span><strong>{likes}</strong> saved · <strong>{passes}</strong> passed</span>
    </div>
  </div>

  {#if top}
    <div class="stage">
      {#if third}
        <div class="card ghost g3" aria-hidden="true">
          <div class="photo"><img src={third.image} alt="" /></div>
          <div class="details ghost-body"></div>
        </div>
      {/if}
      {#if next}
        <div class="card ghost g2" aria-hidden="true">
          <div class="photo"><img src={next.image} alt="" /></div>
          <div class="details ghost-body"></div>
        </div>
      {/if}

      <article
        class="card top"
        style="transform: {transform}; transition: {transition}; opacity: {exiting ? 0 : 1};"
        onpointerdown={down}
      >
        <div class="photo">
          <img src={top.image} alt={`${top.name}, ${top.place}`} draggable="false" />
          <div class="scrim"></div>

          <div class="stamp like" style="opacity: {likeOpacity}">Mine</div>
          <div class="stamp pass" style="opacity: {passOpacity}">Nope</div>

          <div class="overlay">
            <span class="kind">{top.type}</span>
            <h2>{top.name}</h2>
            <p>{top.city ? `${top.city} · ${top.country}` : top.country}</p>
          </div>
        </div>

        <div class="details">
          <div class="price-row">
            <div>
              <span class="price">{formatPrice(top.price)}</span>
              <span class="price-note">asking price</span>
            </div>
            <span class="ref">{top.id}</span>
          </div>

          <dl class="facts">
            {#each facts(top) as [term, value]}
              <div>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            {/each}
          </dl>

          <div class="about">
            <h3>About this home</h3>
            <p>{describe(top)}</p>
          </div>

          <div class="where">
            <span>{top.region ?? top.country}</span>
            <span>Building {top.buildingId} · Unit {top.propertyId}</span>
          </div>

          <div class="foot">
            <a
              class="btn btn-primary"
              href={top.url}
              target="_blank"
              rel="noreferrer noopener"
              onpointerdown={(event) => event.stopPropagation()}
            >
              View original listing
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
            <span class="source">Data &amp; photos: realting.com</span>
          </div>
        </div>
      </article>
    </div>

    <div class="actions">
      <button class="circle pass" onclick={() => commit('pass')} aria-label="Pass on this home">
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      <a
        class="circle small"
        href={top.url}
        target="_blank"
        rel="noreferrer noopener"
        aria-label="Open the original listing"
      >
        <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" /></svg>
      </a>
      <button class="circle like" onclick={() => commit('like')} aria-label="Save this home">
        <svg viewBox="0 0 24 24"
          ><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9Z" /></svg
        >
      </button>
    </div>
    <p class="hint">Drag the card, use ← →, or tap a button.</p>
  {:else}
    <div class="empty">
      <div class="empty-art">
        <svg viewBox="0 0 120 96" aria-hidden="true">
          <path
            d="M22 50 60 20l38 30v40H22Z"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linejoin="round"
          />
          <path d="M60 46v28M52 74h16" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
          <path d="M44 36h32" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".4" />
        </svg>
      </div>
      <h2>That's every home that fits.</h2>
      <p>
        You've seen all {likes + passes} in this deck. Widen your search, or start over and look
        again with fresh eyes.
      </p>
      <div class="empty-actions">
        <button class="btn btn-primary" onclick={onedit}>Widen preferences</button>
        <button class="btn" onclick={onreset}>Start over</button>
        {#if likes > 0}
          <button class="btn btn-ghost" onclick={onmatches}>See {likes} matches</button>
        {/if}
      </div>
      {#if isLive}
        <p class="note">
          Seeing nothing? Make sure <code>schema.sql</code> and <code>seed.sql</code> have been run,
          so <code>listing_cards</code> has rows.
        </p>
      {/if}
    </div>
  {/if}
</div>

<style>
  .discover {
    max-width: 1100px;
    margin: 0 auto;
    padding: clamp(1.1rem, 3vw, 2rem) clamp(1rem, 3vw, 1.75rem) 2.5rem;
    display: grid;
    gap: 0.9rem;
  }

  .head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }
  .head h1 {
    font-size: clamp(1.6rem, 3.4vw, 2.1rem);
    margin: 0.5rem 0 0.35rem;
  }
  .sub { color: var(--muted); font-size: 0.8rem; }
  .head .btn { font-size: 0.8rem; padding: 0.55rem 0.95rem; }

  .ledger { display: grid; gap: 0.4rem; }
  .bar {
    height: 4px;
    border-radius: 999px;
    background: rgba(36, 26, 32, 0.08);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: var(--grad);
    transition: width 0.4s cubic-bezier(0.2, 0.8, 0.25, 1);
  }
  .legend {
    display: flex;
    justify-content: space-between;
    font-size: 0.72rem;
    color: var(--muted);
  }
  .legend strong { color: var(--ink); font-weight: 600; }

  .stage {
    position: relative;
    width: min(1020px, 100%);
    height: clamp(430px, 60vh, 560px);
    margin: 0.5rem auto 0;
    touch-action: pan-y;
    user-select: none;
  }

  .card {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: 1.02fr 1fr;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 26px 60px -34px rgba(63, 20, 42, 0.55);
  }

  .ghost {
    pointer-events: none;
    transition:
      transform 0.3s cubic-bezier(0.2, 0.8, 0.25, 1),
      opacity 0.3s ease;
  }
  .ghost .photo img { filter: saturate(0.85) brightness(0.92); }
  .g2 { transform: translateY(-12px) scale(0.985); }
  .g3 { transform: translateY(-22px) scale(0.97); opacity: 0.7; }
  .ghost-body { background: #fbf7f2; }

  .top { cursor: grab; will-change: transform; }
  .top:active { cursor: grabbing; }

  .photo { position: relative; background: #ddd4cc; min-height: 0; }
  .photo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    pointer-events: none;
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

  .stamp {
    position: absolute;
    top: 1.1rem;
    padding: 0.3rem 0.8rem;
    border-radius: 8px;
    font-family: 'Fraunces', Georgia, serif;
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    border: 2.5px solid currentColor;
    background: rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(3px);
  }
  .stamp.like { left: 1.1rem; color: #ff6b8f; transform: rotate(-10deg); }
  .stamp.pass { right: 1.1rem; color: #fff; transform: rotate(10deg); }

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
  .overlay h2 {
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

  .about h3 {
    font-family: 'Inter', sans-serif;
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
    margin-bottom: 0.3rem;
  }
  .about p {
    font-size: 0.84rem;
    line-height: 1.55;
    color: #5c4c54;
  }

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
  .foot .btn { font-size: 0.8rem; padding: 0.6rem 0.95rem; }
  .foot .btn svg {
    width: 0.95rem;
    height: 0.95rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .source { font-size: 0.64rem; color: var(--muted); }

  .actions {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.9rem;
    padding-top: 0.4rem;
  }
  .circle {
    width: 3.4rem;
    height: 3.4rem;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: #fff;
    border: 1px solid var(--line);
    box-shadow: 0 10px 22px -14px rgba(63, 20, 42, 0.55);
    transition: transform 0.15s, box-shadow 0.15s;
  }
  .circle svg {
    width: 1.4rem;
    height: 1.4rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .circle:hover { transform: translateY(-2px); box-shadow: 0 14px 26px -14px rgba(63, 20, 42, 0.6); }
  .circle.pass { color: #8a7b82; width: 3.6rem; height: 3.6rem; }
  .circle.pass:hover { color: var(--ink); }
  .circle.like {
    width: 4rem;
    height: 4rem;
    background: var(--grad);
    color: #fff;
    border-color: transparent;
    box-shadow: 0 14px 28px -14px rgba(255, 63, 108, 0.9);
  }
  .circle.like svg { width: 1.6rem; height: 1.6rem; }
  .circle.small { width: 2.8rem; height: 2.8rem; color: var(--muted); }
  .circle.small svg { width: 1.05rem; height: 1.05rem; }

  .hint { text-align: center; font-size: 0.7rem; color: var(--muted); }

  .empty {
    text-align: center;
    display: grid;
    justify-items: center;
    gap: 0.8rem;
    padding: clamp(2rem, 8vh, 4rem) 1rem;
  }
  .empty-art { color: rgba(255, 63, 108, 0.55); }
  .empty-art svg { width: 112px; height: 90px; }
  .empty h2 { font-size: 1.8rem; }
  .empty p { color: var(--muted); font-size: 0.88rem; line-height: 1.6; max-width: 40ch; }
  .empty-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; justify-content: center; margin-top: 0.3rem; }
  .empty .note { max-width: 46ch; text-align: left; }
  code {
    font-size: 0.78em;
    background: rgba(36, 26, 32, 0.07);
    padding: 0.1rem 0.3rem;
    border-radius: 5px;
  }

  @media (max-width: 860px) {
    .stage { height: auto; }
    .card { position: relative; grid-template-columns: 1fr; }
    .card.ghost { display: none; }
    .photo { aspect-ratio: 4 / 3; }
    .details { padding: 1.1rem 1.15rem 1.2rem; overflow: visible; }
    .facts { grid-template-columns: repeat(3, 1fr); }
    .overlay h2 { font-size: 1.5rem; }
    .hint { display: none; }
  }

  @media (max-width: 420px) {
    .facts { grid-template-columns: repeat(2, 1fr); }
    .actions { gap: 0.7rem; }
  }
</style>
