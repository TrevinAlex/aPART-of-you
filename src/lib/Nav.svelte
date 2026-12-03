<script>
  let { user, view, likes = 0, live = false, onselect, onsignout } = $props();

  let initials = $derived(
    (user?.name || user?.email || '?')
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('')
  );
</script>

<header class="topbar">
  <button class="logo" onclick={() => onselect('discover')} aria-label="aPART-of-you home">
    a<span class="grad">PART</span>-of-you
  </button>

  <nav class="links" aria-label="Main">
    <button class:active={view === 'discover'} onclick={() => onselect('discover')}>Discover</button>
    <button class:active={view === 'matches'} onclick={() => onselect('matches')}>
      Matches
      {#if likes > 0}<span class="count">{likes}</span>{/if}
    </button>
    <button class:active={view === 'add'} onclick={() => onselect('add')}>Add home</button>
    <button class:active={view === 'preferences'} onclick={() => onselect('preferences')}>
      Preferences
    </button>
  </nav>

  <div class="me">
    {#if !live}<span class="pill" title="Sample listings stored in this browser">Demo data</span>{/if}
    <span class="avatar" title={user?.email}>{initials}</span>
    <button class="btn btn-ghost signout" onclick={onsignout}>Sign out</button>
  </div>
</header>

<nav class="tabbar" aria-label="Main">
  <button class:active={view === 'discover'} onclick={() => onselect('discover')}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8M5.5 9.5V20h13V9.5" /></svg>
    Discover
  </button>
  <button class:active={view === 'matches'} onclick={() => onselect('matches')}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9Z" /></svg>
    Matches
    {#if likes > 0}<span class="dot">{likes}</span>{/if}
  </button>
  <button class:active={view === 'add'} onclick={() => onselect('add')}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
    Add
  </button>
  <button class:active={view === 'preferences'} onclick={() => onselect('preferences')}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2.2" /><circle cx="10" cy="17" r="2.2" /></svg>
    Prefs
  </button>
</nav>

<style>
  .topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    display: flex;
    align-items: center;
    gap: 1.5rem;
    padding: 1.1rem clamp(1rem, 4vw, 2.5rem);
    background: rgba(248, 243, 236, 0.82);
    backdrop-filter: blur(14px);
    border-bottom: 1px solid var(--line);
  }

  .logo {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 1.28rem;
    font-weight: 600;
    letter-spacing: -0.045em;
    padding: 0;
  }
  .grad {
    background: var(--grad);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .links {
    display: flex;
    gap: 0.25rem;
    margin-inline: auto;
    background: rgba(255, 255, 255, 0.6);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 0.25rem;
  }
  .links button {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.5rem 1.05rem;
    border-radius: 999px;
    font-size: 0.88rem;
    font-weight: 500;
    color: var(--muted);
    transition: 0.15s;
  }
  .links button:hover { color: var(--ink); }
  .links button.active {
    background: #fff;
    color: var(--ink);
    font-weight: 600;
    box-shadow: 0 4px 14px -8px rgba(63, 20, 42, 0.5);
  }
  .count {
    background: var(--grad);
    color: #fff;
    border-radius: 999px;
    font-size: 0.68rem;
    font-weight: 700;
    padding: 0.05rem 0.4rem;
    min-width: 1.15rem;
    text-align: center;
  }

  .me { display: flex; align-items: center; gap: 0.6rem; }

  .avatar {
    width: 2.1rem;
    height: 2.1rem;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--ink);
    color: #fff;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.02em;
  }

  .signout { font-size: 0.82rem; padding: 0.55rem 0.85rem; }

  .tabbar { display: none; }

  @media (max-width: 860px) {
    .links { display: none; }
    .signout { display: none; }
    .topbar { justify-content: space-between; }

    .tabbar {
      position: fixed;
      inset: auto 0 0 0;
      z-index: 30;
      display: flex;
      justify-content: space-around;
      padding: 0.55rem 0.5rem calc(0.55rem + env(safe-area-inset-bottom));
      background: rgba(255, 253, 250, 0.92);
      backdrop-filter: blur(14px);
      border-top: 1px solid var(--line);
    }
    .tabbar button {
      position: relative;
      display: grid;
      justify-items: center;
      gap: 0.2rem;
      font-size: 0.66rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--muted);
      padding: 0.25rem 0.8rem;
      border-radius: 14px;
    }
    .tabbar button.active { color: var(--ink); }
    .tabbar svg {
      width: 1.35rem;
      height: 1.35rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.7;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .tabbar button.active svg { stroke: var(--rose); }
    .dot {
      position: absolute;
      top: 0.1rem;
      right: 0.55rem;
      background: var(--grad);
      color: #fff;
      font-size: 0.58rem;
      font-weight: 700;
      border-radius: 999px;
      padding: 0 0.25rem;
      min-width: 0.95rem;
      text-align: center;
    }
  }
</style>
