<script>
  import { goto } from '$app/navigation';
  import PreferencesScreen from '#lib/PreferencesScreen.svelte';
  import { appState } from '#lib/state/app.svelte.js';

  async function handleSave(next) {
    const ok = await appState.savePrefs(next);
    if (ok) await goto('/');
  }
</script>

<PreferencesScreen
  initial={appState.prefs}
  onboarding={!appState.prefs}
  onsave={handleSave}
  oncancel={appState.prefs ? () => goto('/') : null}
/>