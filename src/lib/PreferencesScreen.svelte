<script>
  import { countries, propertyTypes, budgetCeiling, formatPrice } from './listings.js';
  import { appState } from './state/app.svelte.js';

  let { initial = null, onboarding = false, onsave, oncancel } = $props();

  const moveIns = ['Right away', 'In 1–3 months', 'In 3–6 months', 'Just browsing'];
  const bedOptions = [
    { value: 0, label: 'Any' },
    { value: 1, label: '1+' },
    { value: 2, label: '2+' },
    { value: 3, label: '3+' },
    { value: 4, label: '4+' }
  ];

  let countryName = $state('Any country');
  let minPrice = $state(50000);
  let maxPrice = $state(400000);
  let minBeds = $state(0);
  let types = $state([]);
  let moveIn = $state('Right away');
  let saving = $state(false);
  let error = $state('');

  $effect(() => {
    countryName = initial?.country_name ?? 'Any country';
    minPrice = initial?.min_price ?? 50000;
    maxPrice = initial?.max_price ?? 400000;
    minBeds = initial?.min_bedrooms ?? 0;
    types = initial?.types ? [...initial.types] : [];
    moveIn = initial?.move_in ?? 'Right away';
  });

  // Countries come from the seed catalogue plus anything added or edited since,
  // so a home added from the app is reachable from here too.
  let countryOptions = $derived.by(() => {
    const set = new Set([...countries, ...appState.listings.map((home) => home.country).filter(Boolean)]);
    if (countryName && countryName !== 'Any country') set.add(countryName);
    return [...set].sort();
  });

  const step = 5000;

  function setMinPrice(value) {
    minPrice = Math.min(Number(value), maxPrice - step);
  }
  function setMaxPrice(value) {
    maxPrice = Math.max(Number(value), minPrice + step);
  }

  function toggleType(kind) {
    types = types.includes(kind) ? types.filter((t) => t !== kind) : [...types, kind];
  }

  async function submit(event) {
    event.preventDefault();
    if (minPrice >= maxPrice) {
      error = 'Your minimum budget needs to be below your maximum.';
      return;
    }
    saving = true;
    error = '';
    try {
      await onsave({
        country_name: countryName,
        min_price: Math.round(minPrice),
        max_price: Math.round(maxPrice),
        min_bedrooms: minBeds,
        types,
        move_in: moveIn
      });
    } catch (err) {
      error = err.message;
    }
    saving = false;
  }
</script>

<div class:onboarding class="wrap">
  {#if onboarding}
    <header class="brand">
      <span class="wordmark">a<span class="grad">PART</span>-of-you</span>
      <span class="pill">Step 2 of 2</span>
    </header>
  {/if}

  <form class="prefs" onsubmit={submit}>
    <div class="head">
      <span class="pill">{onboarding ? 'Your preferences' : 'Edit preferences'}</span>
      <h1>{onboarding ? 'What does home look like?' : 'Tune your deck'}</h1>
      <p>
        {onboarding
          ? 'A few answers and we’ll only show you homes that already fit. You can change any of this later.'
          : 'Adjust the details and your deck updates to match.'}
      </p>
    </div>

    <section class="block">
      <div class="block-head"><span class="num">01</span><h2>Where</h2></div>
      <div class="chips">
        {#each ['Any country', ...countryOptions] as option}
          <button
            type="button"
            class="chip"
            class:active={countryName === option}
            aria-pressed={countryName === option}
            onclick={() => (countryName = option)}>{option}</button
          >
        {/each}
      </div>
    </section>

    <section class="block">
      <div class="block-head">
        <span class="num">02</span><h2>Budget</h2>
        <span class="value">{formatPrice(minPrice)} – {formatPrice(maxPrice)}</span>
      </div>

      <div class="sliders">
        <label>
          <span>Minimum</span>
          <input
            type="range"
            min="0"
            max={budgetCeiling}
            step={step}
            value={minPrice}
            oninput={(e) => setMinPrice(e.currentTarget.value)}
          />
        </label>
        <label>
          <span>Maximum</span>
          <input
            type="range"
            min="0"
            max={budgetCeiling}
            step={step}
            value={maxPrice}
            oninput={(e) => setMaxPrice(e.currentTarget.value)}
          />
        </label>
      </div>
      <div class="scale"><span>$0</span><span>{formatPrice(budgetCeiling)}+</span></div>
    </section>

    <section class="block">
      <div class="block-head"><span class="num">03</span><h2>Bedrooms</h2></div>
      <div class="chips">
        {#each bedOptions as option}
          <button
            type="button"
            class="chip"
            class:active={minBeds === option.value}
            aria-pressed={minBeds === option.value}
            onclick={() => (minBeds = option.value)}>{option.label}</button
          >
        {/each}
      </div>
    </section>

    <section class="block">
      <div class="block-head">
        <span class="num">04</span><h2>Home type</h2>
        <span class="hint">Leave empty for everything</span>
      </div>
      <div class="chips">
        {#each propertyTypes as kind}
          <button
            type="button"
            class="chip"
            class:active={types.includes(kind)}
            aria-pressed={types.includes(kind)}
            onclick={() => toggleType(kind)}>{kind}</button
          >
        {/each}
      </div>
    </section>

    <section class="block">
      <div class="block-head"><span class="num">05</span><h2>Timing</h2></div>
      <div class="chips">
        {#each moveIns as option}
          <button
            type="button"
            class="chip"
            class:active={moveIn === option}
            aria-pressed={moveIn === option}
            onclick={() => (moveIn = option)}>{option}</button
          >
        {/each}
      </div>
    </section>

    {#if error}<p class="err">{error}</p>{/if}

    <div class="actions">
      <button class="btn btn-primary" type="submit" disabled={saving}>
        {saving ? 'Saving…' : onboarding ? 'Start swiping' : 'Save preferences'}
      </button>
      {#if oncancel}
        <button class="btn btn-ghost" type="button" onclick={oncancel}>Cancel</button>
      {/if}
    </div>
  </form>
</div>

<style>
  .wrap {
    max-width: 780px;
    margin: 0 auto;
    padding: clamp(1.2rem, 4vw, 2.5rem) clamp(1rem, 4vw, 1.5rem) 3rem;
  }
  .wrap.onboarding { min-height: 100dvh; display: flex; flex-direction: column; }

  .brand {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: clamp(1.5rem, 6vh, 3rem);
  }
  .wordmark {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 1.3rem;
    font-weight: 600;
    letter-spacing: -0.045em;
  }
  .grad {
    background: var(--grad);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .prefs {
    display: grid;
    gap: 1.6rem;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-xl);
    padding: clamp(1.3rem, 3.5vw, 2.4rem);
    box-shadow: var(--shadow-lg);
  }
  .onboarding .prefs { margin-block: auto; }

  .head h1 {
    font-size: clamp(1.9rem, 4vw, 2.6rem);
    margin: 0.75rem 0 0.5rem;
  }
  .head p { color: var(--muted); font-size: 0.92rem; line-height: 1.6; max-width: 52ch; }

  .block {
    display: grid;
    gap: 0.85rem;
    padding-top: 1.35rem;
    border-top: 1px solid var(--line);
  }
  .block-head {
    display: flex;
    align-items: baseline;
    gap: 0.6rem;
    flex-wrap: wrap;
  }
  .num {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 0.72rem;
    color: var(--muted);
    letter-spacing: 0.06em;
  }
  .block-head h2 { font-size: 1.15rem; }
  .value {
    margin-left: auto;
    font-weight: 600;
    font-size: 0.92rem;
    font-variant-numeric: tabular-nums;
  }
  .hint { margin-left: auto; font-size: 0.74rem; color: var(--muted); }

  .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }

  .sliders { display: grid; gap: 0.5rem; }
  .sliders label {
    display: grid;
    grid-template-columns: 5.2rem 1fr;
    align-items: center;
    gap: 0.75rem;
    font-size: 0.8rem;
    color: var(--muted);
  }
  input[type='range'] {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 6px;
    border-radius: 999px;
    background: linear-gradient(90deg, rgba(255, 63, 108, 0.85), rgba(255, 122, 61, 0.85));
    outline: none;
  }
  input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #fff;
    border: 2px solid var(--ink);
    box-shadow: 0 3px 10px -3px rgba(63, 20, 42, 0.6);
    cursor: grab;
  }
  input[type='range']::-moz-range-thumb {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #fff;
    border: 2px solid var(--ink);
    cursor: grab;
  }
  .scale {
    display: flex;
    justify-content: space-between;
    font-size: 0.7rem;
    color: var(--muted);
    padding-left: 6rem;
  }

  .actions { display: flex; gap: 0.6rem; align-items: center; flex-wrap: wrap; }
  .actions .btn-primary { flex: 1; min-width: 12rem; }

  @media (max-width: 520px) {
    .sliders label { grid-template-columns: 1fr; gap: 0.3rem; }
    .scale { padding-left: 0; }
  }
</style>