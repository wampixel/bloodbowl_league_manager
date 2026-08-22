<script lang="ts">
    import { page } from '$app/state';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Card from '$lib/components/ui/card.svelte';
    import Crest from '$lib/components/ui/crest.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import TeamStat from '$lib/components/teamStat.svelte';
    import { buttonClass } from '$lib/components/ui/buttonStyles';

    import type { PageData } from './$types';

    interface Props {
        data: PageData
    }

    let { data }: Props = $props();

    const i18n = useI18n();

    let league = $derived(page.params.league ?? '');

    const rankLabel = (rank: number | null, total: number): string =>
        rank === null ? i18n.t('tPreSeason') : i18n.t('tRankOf', { rank, total });
</script>

<div class="flex flex-col gap-5">
    <PageTitle title={i18n.t('teamsTab')}>
        {#snippet actions()}
            {#if data.canCreateTeam}
                <a
                    href={resolve('/leagues/[league]/teams/new', { league })}
                    class={buttonClass()}
                >{i18n.t('tCreateTeam')}</a>
            {/if}
        {/snippet}
    </PageTitle>

    {#if data.teams.length}
        <div class="grid grid-cols-1 gap-3.25 sm:grid-cols-2 xl:grid-cols-4">
            {#each data.teams as team (team.uid)}
                <Card padded={false} banner>
                    <div class="px-4 py-3.75">
                        <div class="flex items-center gap-2.75">
                            <Crest name={team.name} />
                            <p class="kicker min-w-0 truncate">
                                {#if team.divisionName}{team.divisionName} · {/if}
                                {rankLabel(team.rank, team.teamCount)}
                            </p>
                        </div>

                        <a
                            href={resolve('/teams/[id]', { id: team.uid })}
                            class="varsity-card mt-3 block text-ink transition-colors hover:text-accent"
                        >{team.name}</a>

                        <p class="mt-1.75 text-note text-ink-faint">
                            {team.roster} · {team.coachName}
                        </p>

                        <div class="mt-3.25 flex flex-wrap gap-4">
                            <TeamStat
                                value="{team.record.wins}-{team.record.draws}-{team.record.losses}"
                                label={i18n.t('tWDL')}
                            />
                            <TeamStat value={String(team.record.points)} label="PTS" />
                            <TeamStat value={String(team.record.casualties)} label="CAS" tone="warn" />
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
