<script lang="ts">
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Crest from '$lib/components/ui/crest.svelte';
    import FormPips from '$lib/components/ui/formPips.svelte';

    import type { StandingsEntry } from '$lib/server/db/query/standings';

    interface Props {
        entries: StandingsEntry[]
    }

    let { entries }: Props = $props();

    const i18n = useI18n();

    const HEAD = 'stat-figure text-right text-pip tracking-widest uppercase text-ink-faint py-2.5';
    const CELL = 'stat-figure text-right text-body text-ink/70';
</script>

<div class="hidden md:block">
    <div class="standings-grid border-b border-hairline bg-white/1.5 px-4 sm:px-5">
        <div class="{HEAD} text-left">#</div>
        <div class="{HEAD} text-left">{i18n.t('tColTeam')}</div>
        <div class={HEAD}>{i18n.t('tColGp')}</div>
        <div class={HEAD}>{i18n.t('tColW')}</div>
        <div class={HEAD}>{i18n.t('tColD')}</div>
        <div class={HEAD}>{i18n.t('tColL')}</div>
        <div class={HEAD}>{i18n.t('tColTdDiff')}</div>
        <div class={HEAD}>{i18n.t('tColCas')}</div>
        <div class={HEAD}>{i18n.t('tForm')}</div>
        <div class={HEAD}>{i18n.t('tColPts')}</div>
    </div>

    {#each entries as entry (entry.uid)}
        <div
            class="standings-grid items-center border-b border-rule px-4 py-2.75 transition-colors
                hover:bg-accent/5 sm:px-5 {entry.qualified ? '' : 'opacity-82'}"
        >
            <div class="flex items-center gap-2">
                <span class="stat-figure w-4 text-body font-semibold text-ink-faint">{entry.rank}</span>
                <span
                    class="size-1.5 rounded-pill {entry.qualified ? 'bg-accent' : 'bg-ink/20'}"
                ></span>
            </div>

            <div class="flex min-w-0 items-center gap-2.75">
                <Crest name={entry.name} size="sm" />
                <span class="min-w-0">
                    <a
                        href={resolve('/teams/[id]', { id: entry.uid })}
                        class="varsity-card block truncate text-ink transition-colors hover:text-accent"
                    >{entry.name}</a>
                    <span class="mt-0.5 block truncate text-note text-ink-faint">
                        {entry.roster} · {entry.coachName}{#if entry.divisionName} · {entry.divisionName}{/if}
                    </span>
                </span>
            </div>

            <div class={CELL}>{entry.record.played}</div>
            <div class={CELL}>{entry.record.wins}</div>
            <div class={CELL}>{entry.record.draws}</div>
            <div class={CELL}>{entry.record.losses}</div>
            <div class={CELL}>{entry.record.touchdownDiff > 0 ? '+' : ''}{entry.record.touchdownDiff}</div>
            <div class="stat-figure text-right text-body text-warn">{entry.record.casualties}</div>
            <FormPips form={entry.record.form} label={i18n.t('tForm')} class="justify-end" />
            <div class="stat-figure text-right text-lede font-bold">{entry.record.points}</div>
        </div>
    {/each}
</div>

<div class="md:hidden">
    {#each entries as entry (entry.uid)}
        <div class="flex items-center gap-2.75 border-b border-rule px-3.5 py-3">
            <span class="stat-figure w-3.5 text-body font-semibold text-ink-faint">{entry.rank}</span>
            <span class="size-1.5 flex-none rounded-pill {entry.qualified ? 'bg-accent' : 'bg-ink/20'}"></span>

            <div class="min-w-0 flex-1">
                <a
                    href={resolve('/teams/[id]', { id: entry.uid })}
                    class="varsity-card block truncate text-ink transition-colors hover:text-accent"
                >{entry.name}</a>
                <div class="mt-1.25 flex items-center gap-1.75">
                    <span class="text-micro text-ink-faint">
                        {entry.record.wins}{i18n.t('tColW')}
                        {entry.record.draws}{i18n.t('tColD')}
                        {entry.record.losses}{i18n.t('tColL')}
                    </span>
                    <span class="stat-figure text-micro text-ink-faint">
                        TD {entry.record.touchdownDiff > 0 ? '+' : ''}{entry.record.touchdownDiff}
                    </span>
                    <span class="stat-figure text-micro text-warn">
                        {entry.record.casualties} {i18n.t('tColCas')}
                    </span>
                </div>
            </div>

            <div class="flex flex-none flex-col items-end gap-1.5">
                <span class="stat-figure text-lede font-bold">{entry.record.points}</span>
                <FormPips form={entry.record.form} label={i18n.t('tForm')} />
            </div>
        </div>
    {/each}
</div>
