<script>
  import { formatPrice } from '#lib/listings.js';

  let { homes = [], onedit = null, ondelete = null, onopen = null } = $props();

  let hasActions = $derived(Boolean(onedit || ondelete));
</script>

<div class="scroll">
  <table>
    <thead>
      <tr>
        <th scope="col">Listing</th>
        <th scope="col">Where</th>
        <th scope="col">Type</th>
        <th scope="col" class="num">Price</th>
        <th scope="col">Layout</th>
        <th scope="col">Floor</th>
        <th scope="col" class="num">Built</th>
        <th scope="col" class="num">Area</th>
        {#if hasActions}
          <th scope="col" class="actions-col">Actions</th>
        {/if}
      </tr>
    </thead>
    <tbody>
      {#each homes as home (home.id)}
        <tr
          class:clickable={Boolean(onopen)}
          onclick={(event) =>
            onopen && !event.target.closest('a, button') && onopen(home)}
        >
          <td>
            <div class="home">
              {#if home.image}
                <img src={home.image} alt="" loading="lazy" />
              {:else}
                <span class="noimg" aria-hidden="true">?</span>
              {/if}
              <div>
                <strong>
                  {#if onopen}
                    <a
                      href={`/homes/${encodeURIComponent(home.id)}`}
                      onclick={(event) => event.stopPropagation()}>{home.name}</a
                    >
                  {:else}
                    {home.name}
                  {/if}
                </strong>
                <span class="sub">{home.id}</span>
              </div>
            </div>
          </td>
          <td>
            <span class="cell">{home.city ?? home.region ?? '—'}</span>
            <span class="sub">{home.country}</span>
          </td>
          <td><span class="tag">{home.type}</span></td>
          <td class="num">{formatPrice(home.price)}</td>
          <td>
            <span class="cell">{home.bedrooms ?? '—'} bd · {home.bathrooms ?? '—'} ba</span>
            <span class="sub">{home.rooms ?? '—'} rooms</span>
          </td>
          <td>
            <span class="cell">{home.floor ?? '—'} / {home.floors ?? '—'}</span>
          </td>
          <td class="num">{home.built ?? '—'}</td>
          <td class="num">
            {home.area ?? '—'} m²
            {#if home.living && home.area && home.living !== home.area}
              <span class="sub">{home.living} m² living</span>
            {/if}
          </td>
          {#if hasActions}
            <td class="actions-col">
              <div class="row-actions">
                {#if onedit}
                  <button class="btn small" onclick={() => onedit(home)}>Edit</button>
                {/if}
                {#if ondelete}
                  <button class="btn small danger" onclick={() => ondelete(home)}>Delete</button>
                {/if}
              </div>
            </td>
          {/if}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .scroll {
    overflow: auto;
    max-height: min(66vh, 720px);
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: var(--r-lg);
    box-shadow: 0 16px 40px -34px rgba(63, 20, 42, 0.7);
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.82rem;
    min-width: 940px;
  }
  thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    text-align: left;
    background: #fbf6f0;
    border-bottom: 1px solid var(--line);
    padding: 0.7rem 0.8rem;
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--muted);
    white-space: nowrap;
  }
  tbody td {
    padding: 0.6rem 0.8rem;
    border-bottom: 1px solid rgba(36, 26, 32, 0.06);
    vertical-align: middle;
  }
  tbody tr:hover { background: rgba(255, 63, 108, 0.035); }
  tbody tr.clickable { cursor: pointer; }
  .home a { color: inherit; text-decoration: none; }
  .home a:hover { text-decoration: underline; }
  tbody tr:last-child td { border-bottom: 0; }

  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }

  .home { display: flex; align-items: center; gap: 0.65rem; min-width: 15rem; }
  .home img,
  .noimg {
    width: 46px;
    height: 36px;
    border-radius: 8px;
    object-fit: cover;
    background: #e7dfd6;
    flex: none;
    display: grid;
    place-items: center;
    color: var(--muted);
    font-weight: 700;
  }
  .home strong {
    display: block;
    font-weight: 600;
    font-size: 0.84rem;
    line-height: 1.25;
    max-width: 22ch;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cell { display: block; white-space: nowrap; }
  .sub { display: block; font-size: 0.7rem; color: var(--muted); margin-top: 0.1rem; }

  .tag {
    display: inline-flex;
    padding: 0.2rem 0.55rem;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.7);
    font-size: 0.72rem;
    white-space: nowrap;
  }

  .actions-col { text-align: right; }
  .row-actions { display: flex; gap: 0.25rem; justify-content: flex-end; }
  .btn.small { font-size: 0.75rem; padding: 0.4rem 0.7rem; }
  .btn.danger { color: #b31f45; }
  .btn.danger:hover { background: rgba(255, 63, 108, 0.09); box-shadow: none; }

  @media (max-width: 640px) {
    .scroll { max-height: none; }
  }
</style>
