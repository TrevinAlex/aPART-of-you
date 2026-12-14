<script>
  import { goto } from '$app/navigation';
  import { api, isLive } from '#lib/api.js';
  import { demoListings, formatPrice } from '#lib/listings.js';
  import { appState } from '#lib/state/app.svelte.js';

  const shots = [demoListings[13], demoListings[6], demoListings[0]];
  const front = shots[2];

  let mode = $state('signup');
  let name = $state('');
  let email = $state('');
  let password = $state('');
  let busy = $state(false);
  let error = $state('');

  async function submit(event) {
    event.preventDefault();
    error = '';
    busy = true;
    try {
      if (mode === 'signup') {
        if (!name.trim()) throw new Error('Tell us what to call you.');
        const result = await api.signUp(email.trim(), password, name.trim());
        await appState.handleAuthed(result.user);
      } else {
        const result = await api.signIn(email.trim(), password);
        await appState.handleAuthed(result.user);
      }
      await goto(appState.isAdmin ? '/admin' : appState.prefs ? '/' : '/preferences');
    } catch (err) {
      error = err.message;
    }
    busy = false;
  }

  function switchMode(next) {
    mode = next;
    error = '';
  }

  /** Demo shortcut for the fixed admin account. */
  async function adminDemo() {
    error = '';
    busy = true;
    mode = 'login';
    email = 'admin@apartofyou';
    password = 'admin123';
    try {
      const result = await api.signIn(email, password);
      await appState.handleAuthed(result.user);
      await goto('/admin');
    } catch (err) {
      error = err.message;
    }
    busy = false;
  }
</script>

<div class="auth">
  <section class="pitch">
    <div class="pitch-top">
      <span class="wordmark">a<span class="grad">PART</span>-of-you</span>
      <span class="pill light">Renting, but make it a crush</span>
    </div>

    <div class="pitch-copy">
      <h1>Swipe until it<br />feels like <em>home</em>.</h1>
      <p class="lede">
        One home at a time, chosen for the way you actually live. Save what you love,
        pass on what you don't, and only talk to the places that love you back.
      </p>
    </div>

    <div class="trio" aria-hidden="true">
      <figure class="shot back">
        <img src={shots[0].image} alt="" loading="lazy" />
      </figure>
      <figure class="shot mid">
        <img src={shots[1].image} alt="" loading="lazy" />
      </figure>
      <figure class="shot front">
        <img src={front.image} alt="" />
        <figcaption>
          <strong>{front.name}</strong>
          <span>{front.city ? `${front.city}, ${front.country}` : front.country} · {formatPrice(front.price)}</span>
        </figcaption>
      </figure>
    </div>

    <ol class="steps">
      <li><span>01</span>Tell us your country, budget and must-haves.</li>
      <li><span>02</span>Swipe through homes that already fit.</li>
      <li><span>03</span>Your matches become your shortlist.</li>
    </ol>
  </section>

  <section class="panel">
    <div class="card">
      <div class="tabs" role="tablist">
        <button
          role="tab"
          aria-selected={mode === 'signup'}
          class:active={mode === 'signup'}
          onclick={() => switchMode('signup')}>Create account</button
        >
        <button
          role="tab"
          aria-selected={mode === 'login'}
          class:active={mode === 'login'}
          onclick={() => switchMode('login')}>Log in</button
        >
      </div>

      <div class="card-head">
        <h2>{mode === 'signup' ? 'Let’s find your place.' : 'Welcome back.'}</h2>
        <p>
          {mode === 'signup'
            ? 'Make an account, set what you’re looking for, and start swiping.'
            : 'Log in to pick up where your shortlist left off.'}
        </p>
      </div>

      <form onsubmit={submit}>
        {#if mode === 'signup'}
          <div class="field">
            <label for="name">Your name</label>
            <input id="name" bind:value={name} autocomplete="name" placeholder="Ada Lovelace" />
          </div>
        {/if}

        <div class="field">
          <label for="email">Email</label>
          <input
            id="email"
            type="email"
            bind:value={email}
            autocomplete="email"
            placeholder="you@example.com"
            required
          />
        </div>

        <div class="field">
          <label for="password">Password</label>
          <input
            id="password"
            type="password"
            bind:value={password}
            autocomplete={mode === 'signup' ? 'new-password' : 'current-password'}
            placeholder="At least 6 characters"
            minlength="6"
            required
          />
        </div>

        {#if error}<p class="err">{error}</p>{/if}

        <button class="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? 'One moment…' : mode === 'signup' ? 'Create my account' : 'Log in'}
        </button>
      </form>

      <div class="demo-login">
        <span class="or"><span>or</span></span>
        <button class="btn btn-block demo-admin" type="button" onclick={adminDemo} disabled={busy}>
          Admin demo login
        </button>
        <p class="demo-hint">
          Signs in as <strong>admin@apartofyou</strong> to confirm purchases.
        </p>
      </div>

      <p class="switch">
        {mode === 'signup' ? 'Already have an account?' : 'New to aPART-of-you?'}
        <button onclick={() => switchMode(mode === 'signup' ? 'login' : 'signup')}>
          {mode === 'signup' ? 'Log in' : 'Create one'}
        </button>
      </p>

      {#if !isLive}
        <p class="demo">
          <strong>Demo mode.</strong> Sample listings, and accounts are stored in this browser.
          Add your Supabase URL and anon key to go live.
        </p>
      {/if}
    </div>
  </section>
</div>

<style>
  .auth {
    min-height: 100dvh;
    display: grid;
    grid-template-columns: 1.05fr 0.95fr;
  }

  .pitch {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: clamp(1.2rem, 3vh, 2.2rem);
    padding: clamp(1.5rem, 3.5vw, 3.2rem);
    color: #fdf7f2;
    background:
      radial-gradient(38rem 26rem at 12% 0%, rgba(255, 63, 108, 0.42), transparent 62%),
      radial-gradient(34rem 24rem at 92% 88%, rgba(255, 122, 61, 0.34), transparent 60%),
      var(--plum);
    overflow: hidden;
  }

  .pitch-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .wordmark {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 1.35rem;
    font-weight: 600;
    letter-spacing: -0.045em;
  }
  .grad {
    background: linear-gradient(135deg, #ff5f85, #ffb27a);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .pill.light {
    color: rgba(253, 247, 242, 0.75);
    border-color: rgba(253, 247, 242, 0.25);
    background: rgba(253, 247, 242, 0.07);
    text-transform: none;
    letter-spacing: 0.01em;
    font-size: 0.72rem;
  }

  .pitch-copy h1 {
    font-size: clamp(2.4rem, 5vw, 3.9rem);
    line-height: 0.98;
    letter-spacing: -0.035em;
    margin-bottom: 1rem;
  }
  .pitch-copy em {
    font-style: italic;
    background: linear-gradient(120deg, #ff8fae, #ffc39a);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .lede {
    max-width: 34ch;
    color: rgba(253, 247, 242, 0.72);
    font-size: clamp(0.92rem, 1.4vw, 1rem);
    line-height: 1.6;
  }

  .trio {
    position: relative;
    height: clamp(180px, 26vh, 250px);
    margin-block: auto;
  }
  .shot {
    position: absolute;
    margin: 0;
    width: clamp(130px, 15vw, 172px);
    aspect-ratio: 3 / 4;
    border-radius: 18px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: 0 26px 50px -24px rgba(0, 0, 0, 0.7);
    background: #3a2733;
  }
  .shot img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .shot.back {
    left: 4%;
    top: 12%;
    transform: rotate(-9deg) scale(0.88);
    opacity: 0.55;
  }
  .shot.mid {
    left: 30%;
    top: 4%;
    transform: rotate(5deg) scale(0.94);
    opacity: 0.8;
  }
  .shot.front {
    left: 56%;
    top: 0;
    transform: rotate(-3deg);
  }
  .shot figcaption {
    position: absolute;
    inset: auto 0 0 0;
    padding: 0.7rem 0.8rem;
    background: linear-gradient(transparent, rgba(20, 10, 16, 0.85));
    display: grid;
    gap: 0.1rem;
    font-size: 0.68rem;
  }
  .shot figcaption strong { font-size: 0.76rem; font-weight: 600; }
  .shot figcaption span { color: rgba(253, 247, 242, 0.7); }

  .steps {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 0.55rem;
    border-top: 1px solid rgba(253, 247, 242, 0.16);
    padding-top: 1rem;
  }
  .steps li {
    display: flex;
    gap: 0.7rem;
    font-size: 0.82rem;
    color: rgba(253, 247, 242, 0.75);
  }
  .steps span {
    font-family: 'Fraunces', Georgia, serif;
    color: rgba(253, 247, 242, 0.4);
    font-size: 0.78rem;
    padding-top: 0.05rem;
  }

  .panel {
    display: grid;
    place-items: center;
    padding: clamp(1.5rem, 4vw, 3rem);
  }

  .card {
    width: min(420px, 100%);
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-xl);
    padding: clamp(1.4rem, 3vw, 2rem);
    box-shadow: var(--shadow-lg);
    display: grid;
    gap: 1.15rem;
  }

  .tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.25rem;
    padding: 0.25rem;
    background: rgba(36, 26, 32, 0.05);
    border-radius: 999px;
  }
  .tabs button {
    padding: 0.55rem;
    border-radius: 999px;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--muted);
    transition: 0.16s;
  }
  .tabs button.active {
    background: #fff;
    color: var(--ink);
    box-shadow: 0 4px 12px -8px rgba(63, 20, 42, 0.6);
  }

  .card-head h2 { font-size: 1.85rem; margin-bottom: 0.4rem; }
  .card-head p { color: var(--muted); font-size: 0.9rem; line-height: 1.55; }

  form { display: grid; gap: 0.9rem; }

  .demo-login { display: grid; gap: 0.55rem; }
  .or {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    color: var(--muted);
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .or::before,
  .or::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--line);
  }
  .demo-admin { font-size: 0.86rem; padding: 0.7rem 1rem; }
  .demo-hint { text-align: center; font-size: 0.74rem; color: var(--muted); line-height: 1.45; }
  .demo-hint strong { color: var(--ink); font-weight: 600; }

  .switch {
    text-align: center;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .switch button {
    font-weight: 600;
    color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 3px;
    padding: 0;
  }

  .demo {
    font-size: 0.76rem;
    line-height: 1.55;
    color: var(--muted);
    background: rgba(255, 63, 108, 0.06);
    border: 1px dashed rgba(255, 63, 108, 0.28);
    border-radius: var(--r-md);
    padding: 0.7rem 0.85rem;
  }
  .demo strong { color: var(--ink); }

  @media (max-width: 900px) {
    .auth { grid-template-columns: 1fr; }
    .pitch { display: none; }
    .card { border-radius: 0; border: 0; box-shadow: none; background: transparent; }
    .panel { align-items: start; padding-top: 12vh; }
  }
</style>
