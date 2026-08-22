<script lang="ts">
    import { enhance } from '$app/forms';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Card from '$lib/components/ui/card.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';
    import TeamStat from '$lib/components/teamStat.svelte';
    import { buttonClass } from '$lib/components/ui/buttonStyles';

    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    let league = $derived(data.currentLeague?.uid ?? null);
    let arming = $state<string | null>(null);
    let menu = $state<string | null>(null);

    const rankLabel = (rank: number | null, total: number): string =>
        rank === null ? i18n.t('tPreSeason') : i18n.t('tRankOf', { rank, total });

    const GHOST = 'flex-none rounded-badge border border-hairline-strong px-2.5 py-1.5 '
      + 'text-micro font-semibold whitespace-nowrap text-ink-muted transition-colors '
      + 'hover:border-accent-edge hover:text-accent-hover';
</script>

<div class="flex flex-col gap-5">
    <PageTitle title={i18n.t('myTeams')}>
        {#snippet actions()}
            {#if league}
                <a
                    href={resolve('/leagues/[league]/teams/new', { league })}
                    class={buttonClass()}
                >{i18n.t('tNewTeam')}</a>
            {:else}
                <a href={resolve('/leagues/new')} class={buttonClass()}>
                    {i18n.t('createLeague')}
                </a>
            {/if}
        {/snippet}
    </PageTitle>

    {#if form?.message}
        <p
            class="rounded-control border border-hairline-strong bg-white/4 px-3 py-2
                text-body text-ink/80"
            role="status"
        >{form.message}</p>
    {/if}

    {#if data.teams.length}
        <div class="grid grid-cols-[repeat(auto-fill,minmax(17.5rem,1fr))] gap-3.5">
            {#each data.teams as team (team.uid)}
                <Card padded={false} banner>
                    <div class="px-4 py-3.75">
                        <div class="flex items-start gap-2.5">
                            <p class="kicker min-w-0 flex-1">
                                {i18n.t('tLeagueSeason', {
                                    league: team.leagueName,
                                    season: team.seasonNumber,
                                })}
                            </p>

                            <div class="relative flex-none">
                                <button
                                    type="button"
                                    aria-haspopup="menu"
                                    aria-expanded={menu === team.uid}
                                    aria-label={i18n.t('tTeamActions')}
                                    onclick={() => (menu = menu === team.uid ? null : team.uid)}
                                    class="flex size-6 items-center justify-center rounded-badge border
                                        border-hairline-strong text-body text-ink-muted transition-colors
                                        hover:border-accent-edge hover:text-ink"
                                >⋮</button>

                                {#if menu === team.uid}
                                    <button
                                        type="button"
                                        tabindex="-1"
                                        aria-label={i18n.t('tClose')}
                                        class="fixed inset-0 z-40 cursor-default"
                                        onclick={() => (menu = null)}
                                    ></button>
                                    <div
                                        role="menu"
                                        class="absolute top-[calc(100%+0.375rem)] right-0 z-50 min-w-44
                                            overflow-hidden rounded-menu border border-hairline-strong
                                            bg-menu shadow-menu"
                                    >
                                        <a
                                            role="menuitem"
                                            href={resolve('/rosters/[code]', { code: team.rosterCode })}
                                            class="block border-b border-rule px-3 py-2.25 text-note
                                                font-semibold whitespace-nowrap text-ink transition-colors
                                                hover:bg-white/5"
                                        >{i18n.t('tGenericRoster')}</a>
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onclick={() => {
                                                arming = team.uid;
                                                menu = null;
                                            }}
                                            class="block w-full px-3 py-2.25 text-left text-note
                                                font-semibold whitespace-nowrap text-accent-hover
                                                transition-colors hover:bg-accent-soft"
                                        >{i18n.t('tDeleteTeam')}</button>
                                    </div>
                                {/if}
                            </div>
                        </div>

                        <div class="mt-2 flex flex-wrap items-center gap-2">
                            {#if team.status === 'draft'}
                                <StatusBadge label={i18n.t('tDraft')} />
                            {:else if team.status === 'pending'}
                                <StatusBadge label={i18n.t('tPending')} tone="warn" />
                            {:else if team.status === 'archived'}
                                <StatusBadge label={i18n.t('tArchived')} />
                            {/if}
                        </div>

                        <a
                            href={resolve('/teams/[id]', { id: team.uid })}
                            class="varsity-card mt-2.25 block text-ink transition-colors hover:text-accent"
                        >{team.name}</a>

                        <div class="mt-3.5 flex flex-wrap gap-3.5">
                            <TeamStat
                                value="{team.record.wins}-{team.record.draws}-{team.record.losses}"
                                label={i18n.t('tWDL')}
                            />
                            <TeamStat value={i18n.formatGold(team.value)} label="TV" />
                            <TeamStat
                                value={rankLabel(team.rank, team.teamCount)}
                                label={i18n.t('tRank')}
                            />
                        </div>

                        <div class="mt-3.5 flex items-center gap-2.5">
                            {#if arming === team.uid}
                                <span class="text-micro whitespace-nowrap text-ink-muted">
                                    {i18n.t('tDeleteConfirm')}
                                </span>
                                <form
                                    method="POST"
                                    action="?/delete"
                                    use:enhance={() => async ({ update }) => {
                                        arming = null;
                                        await update();
                                    }}
                                >
                                    <input type="hidden" name="team" value={team.uid} />
                                    <button
                                        class="rounded-badge border border-accent-edge bg-accent-soft
                                            px-2.5 py-1.5 text-micro font-semibold whitespace-nowrap
                                            text-accent-hover transition-colors hover:bg-accent-soft/70"
                                    >{i18n.t('tYesDelete')}</button>
                                </form>
                                <button
                                    type="button"
                                    onclick={() => (arming = null)}
                                    class={GHOST}
                                >{i18n.t('tCancel')}</button>
                            {:else}
                                <p class="min-w-0 truncate text-note whitespace-nowrap text-ink-faint">
                                    {i18n.t('tRosterOf', { roster: team.roster })}
                                </p>
                            {/if}
                        </div>
                    </div>
                </Card>
            {/each}
        </div>
    {:else}
        <Card padded={false} banner>
            <EmptyState title={i18n.t('tNoTeams')} />
        </Card>
    {/if}
</div>
