<script>
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import '../app.css';
  import Nav from '#lib/Nav.svelte';
  import { appState } from '#lib/state/app.svelte.js';

  let { children } = $props();

  let adminArea = $derived(page.url.pathname.startsWith('/admin'));

  const writeTitles = { insert: 'Insert', update: 'Update', delete: 'Delete' };

  onMount(() => {
    appState.boot();
  });

  $effect(() => {
    if (appState.booting || appState.bootError) return;
    const path = page.url.pathname;
    const onAdmin = path.startsWith('/admin');

    if (!appState.user && path !== '/auth') {
      goto('/auth');
    } else if (appState.user && !appState.prefs && !onAdmin && path !== '/preferences') {
      goto('/preferences');
    } else if (appState.user && appState.prefs && path === '/auth') {
      goto(appState.isAdmin ? '/admin' : '/');
    }
  });
</script>

{#if appState.booting}
  <div class="splash">
    <span class="mark">a<span class="grad">PART</span>-of-you</span>
    <p>finding your people, one home at a time…</p>
  </div>
{:else if appState.bootError}
  <div class="splash">
    <span class="mark">a<span class="grad">PART</span>-of-you</span>
    <p class="err">{appState.bootError}</p>
    <button class="btn" onclick={() => location.reload()}>Try again</button>
  </div>
{:else if !adminArea && ((!appState.user && page.url.pathname !== '/auth') || (appState.user && !appState.prefs && page.url.pathname !== '/preferences'))}
  <div class="splash">
    <span class="mark">a<span class="grad">PART</span>-of-you</span>
  </div>
{:else}
  {#if appState.user && appState.prefs && !adminArea}
    <Nav />
    <main>
      {@render children()}
    </main>
  {:else}
    {@render children()}
  {/if}

  {#if appState.toast}<div class="toast" role="status">{appState.toast}</div>{/if}
  {#if appState.writeError}
    <div class="modal-backdrop">
      <div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="write-error-title">
        <span class="pill">{appState.writeError.kind} blocked</span>
        <h2 id="write-error-title">{writeTitles[appState.writeError.kind]} error</h2>
        <p>{appState.writeError.message}</p>
        <p class="modal-note">The request was blocked before it changed anything.</p>
        <button class="btn btn-primary" onclick={() => (appState.writeError = null)}>Close</button>
      </div>
    </div>
  {/if}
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

  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: grid;
    place-items: center;
    padding: 1.2rem;
    background: rgba(32, 18, 26, 0.45);
    backdrop-filter: blur(3px);
  }
  .modal {
    width: min(420px, 100%);
    display: grid;
    gap: 0.7rem;
    justify-items: start;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-lg);
    padding: 1.5rem;
    box-shadow: var(--shadow-lg);
    animation: pop 0.18s ease;
  }
  @keyframes pop {
    from { opacity: 0; transform: translateY(8px) scale(0.98); }
    to { opacity: 1; transform: none; }
  }
  .modal h2 { font-size: 1.5rem; }
  .modal p { font-size: 0.9rem; line-height: 1.55; color: #5c4c54; }
  .modal-note { font-size: 0.78rem !important; color: var(--muted) !important; }
  .modal .btn { margin-top: 0.35rem; }

  @media (min-width: 900px) {
    .toast { bottom: 2.5rem; }
  }
</style>