<script lang="ts">
    import { untrack } from 'svelte';

    import { useI18n } from '$lib/i18n/context';
    import Card from '$lib/components/ui/card.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import SelectMenu from '$lib/components/ui/selectMenu.svelte';
    import StatTile from '$lib/components/ui/statTile.svelte';
    import LeaderCard from '$lib/components/leaderCard.svelte';
    import StandingsTable from '$lib/components/standingsTable.svelte';
    import { toRoman } from '$lib/utils/format';

    import type { PageData } from './$types';

    interface Props {
        data: PageData
    }

    let { data }: Props = $props();

    const i18n = useI18n();

    const ALL = 'all';

    let division = $state(untrack(() => data.myDivision ?? ALL));

    let options = $derived([
        {
            value: ALL,
            label: i18n.t('allDivisions'),
            tag: String(data.standings.entries.length),
        },
        ...data.standings.divisions.map(entry => ({
            value: entry.uid,
            label: entry.name,
            hint: entry.uid === data.myDivision ? i18n.t('yourDivision') : undefined,
            tag: String(entry.teamCount),
        })),
    ]);

    let entries = $derived(division === ALL
        ? data.standings.entries
        : data.standings.entries.filter(entry => entry.divisionUid === division));
</script>

<div class="flex flex-col gap-6">
    <PageTitle
        title={i18n.t('seasonStandings', { s: toRoman(data.seasonNumber) })}
        subtitle={i18n.t('tStandingsSub')}
    >
        {#snippet actions()}
            <StatTile
                label={i18n.t('tMatchesPlayed')}
                value={data.standings.stats.matchesPlayed}
                class="min-w-26"
            />
            <StatTile
                label={i18n.t('tColCas')}
                value={data.standings.stats.casualties}
                class="min-w-26"
            />
            <StatTile
                label={i18n.t('tTdPerMatch')}
                value={i18n.formatDecimal(data.standings.stats.touchdownsPerMatch)}
                class="min-w-26"
            />
        {/snippet}
    </PageTitle>

    <Card padded={false}>
        <div
            class="flex flex-wrap items-center gap-3 border-b border-hairline px-4 py-3 sm:px-5"
        >
            {#if data.standings.divisions.length}
                <SelectMenu {options} bind:value={division} label={i18n.t('allDivisions')} />
            {:else}
                <p class="text-panel font-semibold text-ink">{i18n.t('leagueTable')}</p>
            {/if}
            <p class="stat-figure ml-auto text-micro text-ink-faint">{i18n.t('topFour')}</p>
        </div>

        {#if entries.length}
            <StandingsTable {entries} />

            <div
                class="flex flex-wrap items-center gap-4 border-t border-hairline px-4 py-3
                    text-note text-ink-faint sm:px-5"
            >
                <span class="flex items-center gap-1.5">
                    <span class="size-1.5 rounded-pill bg-accent"></span>
                    {i18n.t('tPlayoffPos')}
                </span>
                <span class="flex items-center gap-1.5">
                    <span class="size-1.5 rounded-pill bg-ink/20"></span>
                    {i18n.t('tEliminated')}
                </span>
            </div>
        {:else}
            <EmptyState title={i18n.t('tNoTeams')} />
        {/if}
    </Card>

    <div class="grid grid-cols-[repeat(auto-fit,minmax(16.25rem,1fr))] gap-3.5">
        <LeaderCard
            title={i18n.t('tTopScorer')}
            unit={i18n.t('tTouchdownsShort')}
            entries={data.leaders.scorers}
        />
        <LeaderCard
            title={i18n.t('tMostCasualties')}
            unit={i18n.t('tColCas')}
            entries={data.leaders.bruisers}
        />
        <LeaderCard
            title={i18n.t('tBiggestRiser')}
            unit={i18n.t('tSppShort')}
            entries={data.leaders.risers}
        />
    </div>
</div>
