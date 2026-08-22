<script lang="ts">
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';

    import type { LeaderEntry } from '$lib/server/db/query/standings';

    interface Props {
        title: string
        unit: string
        entries: LeaderEntry[]
    }

    let { title, unit, entries }: Props = $props();

    const i18n = useI18n();

    let index = $state(0);
    let current = $derived(entries[Math.min(index, entries.length - 1)] ?? null);

    const move = (delta: number) => {
        if (!entries.length) return;
        index = (index + delta + entries.length) % entries.length;
    };

    const ARROW = 'stat-figure flex size-5.5 items-center justify-center rounded-chip border '
      + 'border-hairline-strong text-note text-ink-muted transition-colors '
      + 'hover:border-accent-edge hover:text-accent disabled:opacity-30';
</script>

<div class="rounded-card border border-hairline bg-card px-4 py-4 sm:px-4.5">
    <div class="flex items-center gap-2.5">
        <p class="kicker">{title}</p>
        <div class="ml-auto flex items-center gap-1.5">
            {#if entries.length}
                <span class="stat-figure text-caret text-ink-faint">
                    {i18n.t('tLeaderRank', { rank: index + 1, total: entries.length })}
                </span>
            {/if}
            <button
                type="button"
                aria-label={i18n.t('tPrevLeader')}
                disabled={entries.length < 2}
                onclick={() => move(-1)}
                class={ARROW}
            >‹</button>
            <button
                type="button"
                aria-label={i18n.t('tNextLeader')}
                disabled={entries.length < 2}
                onclick={() => move(1)}
                class={ARROW}
            >›</button>
        </div>
    </div>

    {#if current}
        <div class="mt-3 flex flex-wrap items-baseline gap-2.25">
            <p class="varsity-card text-ink">{current.player}</p>
            <p class="stat-figure text-stat font-semibold text-accent">{current.value} {unit}</p>
        </div>

        <div class="mt-1.5 flex flex-wrap items-baseline gap-1.5">
            <a
                href={resolve('/teams/[id]', { id: current.teamUid })}
                class="text-help font-semibold text-ink/75 underline transition-colors hover:text-accent"
            >{current.teamName}</a>
            <span class="text-help text-ink-faint">· {current.position}</span>
        </div>

        <div class="mt-3.5 flex items-center gap-1.25">
            {#each entries as entry, position (entry.player + entry.teamUid)}
                <button
                    type="button"
                    aria-label={i18n.t('tShowLeader', { rank: position + 1 })}
                    aria-current={position === index}
                    onclick={() => (index = position)}
                    class="h-1.25 rounded-pill transition-colors
                        {position === index ? 'w-4.5 bg-accent' : 'w-1.25 bg-white/16'}"
                ></button>
            {/each}
        </div>
    {:else}
        <p class="mt-3 text-body text-ink-faint">{i18n.t('tNoLeaderYet')}</p>
    {/if}
</div>
