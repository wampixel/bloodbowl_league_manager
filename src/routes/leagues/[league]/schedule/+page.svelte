<script lang="ts">
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import { buttonClass } from '$lib/components/ui/buttonStyles';
    import Card from '$lib/components/ui/card.svelte';
    import Disclosure from '$lib/components/ui/disclosure.svelte';
    import EmptyCard from '$lib/components/ui/emptyCard.svelte';
    import Field from '$lib/components/ui/field.svelte';
    import FormMessage from '$lib/components/ui/formMessage.svelte';
    import ListRow from '$lib/components/ui/listRow.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';
    import { toRoman } from '$lib/utils/format';

    import type { SubmitFunction } from '@sveltejs/kit';
    import type { RoundStatus, ScheduleGame } from '$lib/server/db/query/match';
    import type { TranslationKey } from '$lib/i18n';
    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    const withTimezone: SubmitFunction = ({ formData }) => {
        formData.set('tzOffset', String(new Date().getTimezoneOffset()));
    };

    const STATUS: Record<RoundStatus, TranslationKey> = {
        played: 'tRoundPlayed',
        live: 'tRoundLive',
        final: 'tRoundFinal',
        scheduled: 'tRoundScheduled',
    };

    let league = $derived(page.params.league ?? '');
    let schedule = $derived(data.schedule);
    let rounds = $derived(schedule?.rounds ?? []);

    let openRound = $state<number | null | undefined>();

    let shownRound = $derived(openRound === undefined
        ? rounds.find(round => round.status === 'live')?.round ?? rounds[0]?.round ?? null
        : openRound);

    const toggle = (round: number) => {
        openRound = shownRound === round ? null : round;
    };

    const nameTone = (game: ScheduleGame, home: boolean): string => {
        if (game.outcome === null) return 'text-ink/75';
        const won = home ? game.outcome === 'W' : game.outcome === 'L';
        return won ? 'text-ink' : 'text-ink/50';
    };
</script>

{#snippet gameRow(game: ScheduleGame)}
    <ListRow
        class="fixture-grid items-center gap-3 last:border-b-0 transition-colors hover:bg-accent/5"
    >
        <span class="truncate text-right text-label font-medium {nameTone(game, true)}">
            {game.homeName}
        </span>

        <span
            class="stat-figure rounded-chip px-1 py-0.75 text-center text-body font-semibold
                {game.outcome === null ? 'text-ink-faint' : 'bg-white/5 text-ink'}"
        >
            {game.outcome === null ? i18n.t('tVersus') : `${game.homeScore} – ${game.awayScore}`}
        </span>

        <span class="truncate text-label font-medium {nameTone(game, false)}">
            {game.awayName}
        </span>

        {#if game.report === 'ready'}
            <a
                href={resolve('/leagues/[league]/matches/[match]/result', {
                    league,
                    match: game.uid,
                })}
                class={buttonClass('danger', 'sm', 'whitespace-nowrap')}
            >{i18n.t('tReportResultShort')}</a>
        {:else if game.report === 'pending'}
            <span
                aria-disabled="true"
                title={i18n.t('tSheetsPending')}
                class={buttonClass(
                    'secondary',
                    'sm',
                    'cursor-not-allowed whitespace-nowrap opacity-40',
                )}
            >{i18n.t('tReportResultShort')}</span>
        {:else}
            <span class="stat-figure truncate text-right text-note text-ink-faint">
                {#if game.outcome !== null}
                    {i18n.t('tCasualtyCount', { count: game.casualties })}
                {:else if game.kickoffAt}
                    {i18n.formatDate(game.kickoffAt, { hour: '2-digit', minute: '2-digit' })}
                {/if}
            </span>
        {/if}
    </ListRow>
{/snippet}

<div class="flex flex-col gap-6">
    <PageTitle title={i18n.t('tScheduleTitle', { s: toRoman(schedule?.seasonNumber ?? 1) })} />

    <FormMessage message={form?.message} />

    {#if !rounds.length}
        <EmptyCard title={i18n.t('tNoFixtures')}>
            {#snippet actions()}
                {#if data.role === 'commissioner'}
                    <form
                        method="POST"
                        action="?/generate"
                        use:enhance={withTimezone}
                        class="flex flex-wrap items-end justify-center gap-3"
                    >
                        <Field
                            label={i18n.t('tFirstKickoffDate')}
                            name="date"
                            type="date"
                            value={data.defaultKickoffDate}
                            required
                        />
                        <Field
                            label={i18n.t('tFirstKickoffTime')}
                            name="time"
                            type="time"
                            value={data.defaultKickoffTime}
                            required
                        />
                        <Button class="mb-0.5">{i18n.t('tGenerateSchedule')}</Button>
                    </form>
                {/if}
            {/snippet}
        </EmptyCard>
    {:else}
        <div class="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] xl:items-start">
            <div class="flex flex-col gap-3">
                {#each rounds as round (round.round)}
                    <Card padded={false}>
                        <Disclosure
                            open={shownRound === round.round}
                            onToggle={() => toggle(round.round)}
                        >
                            <span class="text-panel font-semibold text-ink">
                                {i18n.t('tRoundLabel', { n: round.round })}
                            </span>

                            {#if round.kickoffAt}
                                <span class="text-note text-ink-muted">
                                    {i18n.formatDate(round.kickoffAt, {
                                        weekday: 'short',
                                        day: 'numeric',
                                        month: 'short',
                                    })}
                                </span>
                            {/if}

                            <StatusBadge
                                label={i18n.t(STATUS[round.status])}
                                tone={round.status === 'live' ? 'danger' : 'neutral'}
                            />

                            {#snippet meta()}
                                <span class="stat-figure text-note text-ink-faint">
                                    {i18n.t('tMatchCount', { count: round.games.length })}
                                </span>
                            {/snippet}

                            {#snippet panel()}
                                {#each round.games as game (game.uid)}
                                    {@render gameRow(game)}
                                {/each}
                            {/snippet}
                        </Disclosure>
                    </Card>
                {/each}
            </div>

            <Card title={i18n.t('tBracket')}>
                {#if schedule?.semis.length}
                    <div class="flex items-stretch gap-3.5">
                        <div class="flex flex-1 flex-col justify-around gap-3.5">
                            {#each schedule.semis as semi (semi.label)}
                                <div
                                    class="overflow-hidden rounded-tile border border-hairline-strong
                                        bg-white/2"
                                >
                                    <p class="kicker border-b border-rule px-2.75 py-1.75">
                                        {i18n.t(semi.label === 'sf1' ? 'tSemi1' : 'tSemi2')}
                                    </p>
                                    <p
                                        class="flex items-center justify-between gap-2 border-b
                                            border-rule px-2.75 py-2.25 text-body font-semibold"
                                    >
                                        <span class="truncate">{semi.homeName}</span>
                                        <span class="stat-figure flex-none text-ink-muted">
                                            {semi.homeSeed}
                                        </span>
                                    </p>
                                    <p
                                        class="flex items-center justify-between gap-2 px-2.75
                                            py-2.25 text-body font-semibold"
                                    >
                                        <span class="truncate">{semi.awayName}</span>
                                        <span class="stat-figure flex-none text-ink-muted">
                                            {semi.awaySeed}
                                        </span>
                                    </p>
                                </div>
                            {/each}
                        </div>

                        <div class="flex w-6 flex-none items-center justify-center">
                            <span class="h-3/5 w-px bg-hairline-strong"></span>
                        </div>

                        <div class="flex flex-1 items-center">
                            <div
                                class="w-full rounded-tile border border-accent-edge bg-accent/6
                                    px-3.25 py-3.5"
                            >
                                <p class="kicker text-accent">{data.leagueName}</p>
                                <p class="varsity-card mt-2.5 text-ink/85">
                                    {i18n.t('tWinnerOf', { m: i18n.t('tSemi1') })}<br />
                                    {i18n.t('tWinnerOf', { m: i18n.t('tSemi2') })}
                                </p>
                                <p class="mt-2.5 text-note text-ink-faint">
                                    {i18n.t('tRoundLabel', { n: schedule.finalRound })}
                                </p>
                            </div>
                        </div>
                    </div>
                {:else}
                    <p class="text-note text-ink-muted">{i18n.t('tBracketPending')}</p>
                {/if}
            </Card>
        </div>
    {/if}
</div>
