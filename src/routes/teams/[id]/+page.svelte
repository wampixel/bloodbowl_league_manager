<script lang="ts">
    import { enhance } from '$app/forms';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import Crest from '$lib/components/ui/crest.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatTile from '$lib/components/ui/statTile.svelte';
    import TeamStat from '$lib/components/teamStat.svelte';

    import type { TranslationKey } from '$lib/i18n';
    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    const METRIC_LABELS: Record<string, TranslationKey> = {
        touchdownsFor: 'mTouchdownsFor',
        touchdownsAgainst: 'mTouchdownsAgainst',
        casualtiesFor: 'mCasualtiesFor',
        casualtiesAgainst: 'mCasualtiesAgainst',
        completions: 'mCompletions',
        interceptions: 'mInterceptions',
    };

    const OUTCOME_DOT: Record<string, string> = {
        W: 'bg-positive',
        D: 'bg-ink/35',
        L: 'bg-warn/75',
    };

    let team = $derived(data.team);
    let page = $derived(data.page);
    let logOpen = $state(false);
    let naming = $state(false);

    const splitLabel = (label: string): string => {
        if (label === 'home') return i18n.t('tSplitHome');
        if (label === 'away') return i18n.t('tSplitAway');
        return i18n.t('tSplitVs', { division: label });
    };

    const signed = (value: number): string => `${value > 0 ? '+' : ''}${value}`;

    const CELL = 'stat-figure text-right text-body';
</script>

<div class="flex flex-col gap-5">
    {#if form?.message}
        <p
            class="rounded-control border border-hairline-strong bg-white/4 px-3 py-2
                text-body text-ink/80"
            role="status"
        >{form.message}</p>
    {/if}

    <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2">
        <a
            href={resolve('/leagues/[league]/teams', { league: team.leagueUid })}
            class="text-help font-semibold text-ink-muted transition-colors hover:text-accent"
        >‹ {i18n.t('teamsTab')}</a>
        <span class="stat-figure text-note text-ink/25">/</span>
        <span class="text-help font-semibold text-ink/75">{team.name}</span>
    </nav>

    <Card padded={false} banner>
        <div class="flex flex-wrap items-center gap-5 px-5 py-5.5">
            <Crest name={team.name} size="lg" class="text-accent" />

            <div class="min-w-50 shrink grow basis-60">
                <p class="kicker">
                    {team.roster}{#if team.divisionName} · {team.divisionName}{/if}
                    · {i18n.t('tCoachKicker', { name: team.coachName })}
                </p>
                <PageTitle title={team.name} variant="banner" class="mt-1.75" />
            </div>

            <div class="flex flex-wrap gap-5.5">
                <TeamStat
                    value="{page.record.wins}-{page.record.draws}-{page.record.losses}"
                    label={i18n.t('tWDL')}
                />
                <TeamStat value={String(page.record.points)} label={i18n.t('tPoints')} />
                <TeamStat
                    value={team.rank === null ? '—' : `#${team.rank}`}
                    label={i18n.t('tSeed')}
                />
                <TeamStat value={page.streak} label={i18n.t('tStreak')} />
            </div>
        </div>

        {#snippet footer()}
            {i18n.t('tPublicTeamNote')}
        {/snippet}
    </Card>

    <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
        {#each page.metrics as metric (metric.metric)}
            <StatTile
                label={i18n.t(METRIC_LABELS[metric.metric])}
                value={metric.value}
                rank={metric.rank ?? undefined}
                average={i18n.t('tPerMatch', { value: i18n.formatDecimal(metric.average) })}
            />
        {/each}
    </div>

    <div class="flex flex-wrap justify-center gap-8.5 px-0.5 py-1 text-center">
        {#each page.splits as split (split.label)}
            <div class="min-w-30">
                <p class="kicker">{splitLabel(split.label)}</p>
                <div class="mt-1.75 flex items-baseline justify-center gap-2.5">
                    <span class="stat-figure text-stat font-semibold">
                        {split.record.wins}-{split.record.draws}-{split.record.losses}
                    </span>
                    <span class="stat-figure text-note text-ink-muted">
                        TD {signed(split.record.touchdownDiff)}
                    </span>
                    <span class="stat-figure text-note text-warn">
                        {split.record.casualties} {i18n.t('tColCas')}
                    </span>
                </div>
            </div>
        {/each}
    </div>

    <Card padded={false}>
        <button
            type="button"
            aria-expanded={logOpen}
            onclick={() => (logOpen = !logOpen)}
            class="flex w-full items-center gap-2.5 border-b border-hairline px-4 py-3.5
                text-left transition-colors hover:bg-white/3 sm:px-5"
        >
            <span class="text-panel font-semibold text-ink">{i18n.t('gameLog')}</span>
            <span class="text-note text-ink-faint">
                {i18n.t('tMatchCount', { count: page.log.length })}
            </span>
            <span class="stat-figure ml-auto text-kicker text-ink-muted">
                {logOpen ? '▴' : '▾'}
            </span>
        </button>

        {#if logOpen}
            {#each page.log as entry (entry.uid)}
                <div
                    class="grid grid-cols-[2.75rem_0.5rem_minmax(0,1fr)_4.5rem_4rem] items-center
                        gap-2.5 border-b border-rule px-4 py-2.75 sm:px-5"
                >
                    <span class="stat-figure text-micro text-ink-faint">
                        {entry.round ? `R${entry.round}` : '—'}
                    </span>
                    <span class="size-2 rounded-pill {OUTCOME_DOT[entry.outcome]}"></span>
                    <a
                        href={resolve('/teams/[id]', { id: entry.opponentUid })}
                        class="truncate text-label text-ink transition-colors hover:text-accent"
                    >{entry.opponent}</a>
                    <span class="stat-figure text-center text-label font-semibold">{entry.score}</span>
                    <span class="stat-figure text-right text-micro text-warn">
                        {entry.casualties} {i18n.t('tColCas')}
                    </span>
                </div>
            {:else}
                <EmptyState title={i18n.t('tNoFixtures')} />
            {/each}
        {/if}
    </Card>

    <Card title={i18n.t('friendlies')} padded={false}>
        {#snippet actions()}
            <span class="text-note text-ink-faint">{i18n.t('notCounted')}</span>
            {#if data.canRecordFriendly}
                <a
                    href={resolve('/me/friendlies/new')}
                    class="rounded-control border border-accent-edge bg-accent-soft px-2.75 py-1.75
                        text-note font-semibold text-accent transition-colors hover:bg-accent-soft/70"
                >+ {i18n.t('recordFriendly')}</a>
            {/if}
        {/snippet}

        {#each page.friendlies as friendly (friendly.uid)}
            <div
                class="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-3 border-b
                    border-rule px-4 py-3 sm:px-5"
            >
                <span class="truncate text-label text-ink">{friendly.opponent}</span>
                <span class="stat-figure text-center text-label font-semibold">{friendly.score}</span>
            </div>
        {:else}
            <EmptyState title={i18n.t('tNoFriendly')} />
        {/each}
    </Card>

    <Card title={i18n.t('publicRoster')} padded={false}>
        {#snippet actions()}
            <span class="text-note text-ink-faint">
                {data.rosterVisible ? i18n.t('tRosterNote') : i18n.t('tRosterHidden')}
            </span>
            {#if data.isOwner && page.roster.length}
                <button
                    type="button"
                    onclick={() => (naming = !naming)}
                    class="flex-none rounded-badge border border-hairline-strong px-2.5 py-1.5
                        text-micro font-semibold whitespace-nowrap text-ink-muted transition-colors
                        hover:border-accent-edge hover:text-accent"
                >{naming ? i18n.t('tCancel') : i18n.t('tNamePlayers')}</button>
            {/if}
        {/snippet}

        {#if data.rosterVisible && page.roster.length}
            <form
                method="POST"
                action="?/rename"
                use:enhance={() => async ({ update }) => {
                    naming = false;
                    await update();
                }}
                class="overflow-x-auto"
            >
                <div class="min-w-3xl">
                    <div
                        class="roster-grid gap-2.5 border-b border-hairline bg-white/1.5
                            px-4 py-2.5 sm:px-5"
                    >
                        <div class="kicker">#</div>
                        <div class="kicker">{i18n.t('tColPlayer')}</div>
                        <div class="kicker">{i18n.t('tColPos')}</div>
                        <div class="kicker text-right">{i18n.t('tColGp')}</div>
                        <div class="kicker text-right">TD</div>
                        <div class="kicker text-right">CAS</div>
                        <div class="kicker text-right">COMP</div>
                        <div class="kicker text-right">INT</div>
                        <div class="kicker text-right">MVP</div>
                        <div class="kicker text-right">SPP</div>
                    </div>

                    {#each page.roster as line (line.uid)}
                        <div
                            class="roster-grid items-center gap-2.5 border-b border-rule
                                px-4 py-2.5 sm:px-5"
                        >
                            <span class="stat-figure text-note text-ink-faint">{line.number}</span>
                            {#if naming}
                                <input
                                    name="name:{line.uid}"
                                    value={line.rawName}
                                    maxlength={60}
                                    placeholder={i18n.t('tPlayerNamePlaceholder')}
                                    class="w-full rounded-control border border-hairline-strong bg-white/3
                                        px-2 py-1.5 text-label text-ink outline-none transition-colors
                                        placeholder:text-ink-faint focus:border-accent"
                                />
                            {:else}
                                <span
                                    class="truncate text-label font-semibold text-ink"
                                >{line.name}</span>
                            {/if}
                            <span class="truncate text-note text-ink-muted">{line.position}</span>
                            <span class="{CELL} text-ink/65">{line.games}</span>
                            <span class="{CELL} font-semibold">{line.touchdowns}</span>
                            <span class="{CELL} font-semibold text-warn">{line.casualties}</span>
                            <span class="{CELL} text-ink/65">{line.completions}</span>
                            <span class="{CELL} text-ink/65">{line.interceptions}</span>
                            <span class="{CELL} text-ink/65">{line.mvp}</span>
                            <span class="{CELL} font-bold text-accent">{line.spp}</span>
                        </div>
                    {/each}

                    {#if naming}
                        <div class="flex flex-wrap gap-2.25 px-4 py-4 sm:px-5">
                            <Button size="sm">{i18n.t('tSave')}</Button>
                        </div>
                    {/if}
                </div>
            </form>
        {:else}
            <EmptyState
                title={data.rosterVisible ? i18n.t('tNoTeams') : i18n.t('tRosterHidden')}
            />
        {/if}
    </Card>
</div>
