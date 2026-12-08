<script>
  let { value = $bindable(''), options = [], label = '', placeholder = 'Choose…' } = $props();

  let open = $state(false);
  let root = $state(null);

  function choose(option) {
    value = option;
    open = false;
  }

  function onWindowClick(event) {
    if (open && root && !root.contains(event.target)) open = false;
  }

  function onWindowKeydown(event) {
    if (event.key === 'Escape') open = false;
  }
</script>

<svelte:window onclick={onWindowClick} onkeydown={onWindowKeydown} />

<div class="dd" bind:this={root}>
  <button
    type="button"
    class="trigger"
    class:open
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label={label}
    onclick={() => (open = !open)}
  >
    <span class="value" class:empty={!value}>{value || placeholder}</span>
    <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
  </button>

  {#if open}
    <ul class="menu" role="listbox" aria-label={label}>
      {#each options as option}
        <li>
          <button
            type="button"
            role="option"
            aria-selected={value === option}
            class="option"
            class:active={value === option}
            onclick={() => choose(option)}
          >
            <span>{option}</span>
            {#if value === option}
              <svg class="check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4 4L19 7" /></svg>
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .dd { position: relative; }

  .trigger {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    padding: 0.7rem 0.85rem;
    border-radius: var(--r-md);
    border: 1px solid var(--line);
    background: #fff;
    font-size: 0.88rem;
    text-align: left;
    transition: border-color 0.15s, box-shadow 0.15s;
  }
  .trigger:hover { border-color: rgba(36, 26, 32, 0.22); }
  .trigger.open,
  .trigger:focus-visible {
    outline: none;
    border-color: rgba(255, 63, 108, 0.55);
    box-shadow: 0 0 0 4px rgba(255, 63, 108, 0.1);
  }
  .value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .value.empty { color: var(--muted); }

  .chev {
    width: 1rem;
    height: 1rem;
    flex: none;
    fill: none;
    stroke: var(--muted);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: transform 0.15s ease;
  }
  .trigger.open .chev { transform: rotate(180deg); }

  .menu {
    position: absolute;
    top: calc(100% + 0.35rem);
    left: 0;
    right: 0;
    z-index: 10;
    margin: 0;
    padding: 0.3rem;
    list-style: none;
    max-height: 15rem;
    overflow: auto;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-lg);
  }
  .option {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    padding: 0.55rem 0.7rem;
    border-radius: 10px;
    font-size: 0.88rem;
    text-align: left;
    color: var(--ink);
  }
  .option:hover { background: rgba(36, 26, 32, 0.05); }
  .option.active { background: rgba(255, 63, 108, 0.1); font-weight: 600; }

  .check {
    width: 0.95rem;
    height: 0.95rem;
    flex: none;
    fill: none;
    stroke: var(--rose);
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
