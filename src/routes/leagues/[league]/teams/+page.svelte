<script lang="ts">
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import Crest from '$lib/components/ui/crest.svelte';
    import EmptyCard from '$lib/components/ui/emptyCard.svelte';
    import FormMessage from '$lib/components/ui/formMessage.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';
    import TeamStat from '$lib/components/teamStat.svelte';
    import { buttonClass } from '$lib/components/ui/buttonStyles';
    import { chipClass } from '$lib/components/ui/chipStyles';

    import type { ButtonVariant } from '$lib/components/ui/buttonStyles';
    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    let league = $derived(page.params.league ?? '');

    const rankLabel = (rank: number | null, total: number): string =>
        rank === null ? i18n.t('tPreSeason') : i18n.t('tRankOf', { rank, total });
</script>

{#snippet decision(approval: string, action: string, variant: ButtonVariant, label: string)}
    <form method="POST" {action} use:enhance>
        <input type="hidden" name="approval" value={approval} />
        <Button size="sm" {variant}>{label}</Button>
    </form>
{/snippet}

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

    <FormMessage message={form?.message} tone="positive" />

    {#if data.pending.length}
        <section class="flex flex-col gap-3.25">
            <div class="flex items-center gap-2.5">
                <h2 class="text-panel font-semibold text-ink">{i18n.t('tPendingTeams')}</h2>
                <StatusBadge label={String(data.pending.length)} tone="warn" />
            </div>

            <div class="grid grid-cols-1 gap-3.25 sm:grid-cols-2 xl:grid-cols-4">
                {#each data.pending as team (team.uid)}
                    {@const review = resolve('/leagues/[league]/admin/teams/[team]', {
                        league,
                        team: team.uid,
                    })}
                    <Card padded={false} banner>
                        <div class="px-4 py-3.75">
                            <div class="flex items-center gap-2.75">
                                <Crest name={team.name} />
                                <p class="kicker min-w-0 truncate">{team.roster}</p>
                                <StatusBadge
                                    class="ml-auto"
                                    label={i18n.t('tPending')}
                                    tone="warn"
                                />
                            </div>

                            <a
                                href={review}
                                class="varsity-card mt-3 block text-ink transition-colors
                                    hover:text-accent"
                            >{team.name}</a>

                            <p class="mt-1.75 text-note text-ink-faint">
                                {i18n.t('tCoachKicker', { name: team.coachName })}
                            </p>

                            <div class="mt-3.25 flex flex-wrap gap-4">
                                <TeamStat
                                    value={i18n.formatGold(team.value)}
                                    label={i18n.t('tTeamValue')}
                                />
                            </div>

                            <div class="mt-3.5 flex flex-wrap items-center gap-2">
                                {@render decision(
                                    team.approvalUid,
                                    '?/approve',
                                    'positive',
                                    i18n.t('tApprove'),
                                )}
                                {@render decision(
                                    team.approvalUid,
                                    '?/reject',
                                    'danger',
                                    i18n.t('tReject'),
                                )}
                                <a href={review} class={chipClass()}>{i18n.t('tDetails')}</a>
                            </div>
                        </div>
                    </Card>
                {/each}
            </div>
        </section>
    {/if}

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
        <EmptyCard title={i18n.t('tNoTeams')} />
    {/if}
</div>
