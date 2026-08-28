<script lang="ts">
    import { onMount, untrack } from 'svelte';
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import FormMessage from '$lib/components/ui/formMessage.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';
    import MatchResultSide from '$lib/components/matchResultSide.svelte';
    import { buttonClass } from '$lib/components/ui/buttonStyles';
    import {
        TALLY_KEYS,
        draftKey,
        draftProblems,
        matchDraft,
        restoreDraft,
        sideTally,
    } from '$lib/utils/matchDraft';

    import type { DraftProblem, MatchSide, TallyKey } from '$lib/utils/matchDraft';
    import type { TranslationKey } from '$lib/i18n';
    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    const SIDES: MatchSide[] = ['home', 'away'];

    const SIDE_LABELS: Record<MatchSide, TranslationKey> = {
        home: 'tSideHome',
        away: 'tSideAway',
    };

    const FIELDS: Record<TallyKey, string> = {
        touchdowns: 'td',
        completions: 'comp',
        deflections: 'defl',
        interceptions: 'int',
        casualties: 'cas',
    };

    const PROBLEM_LABELS: Record<DraftProblem['kind'], TranslationKey> = {
        fans_roll: 'tProblemFansRoll',
        mvp: 'tProblemMvp',
        injury_missing: 'tProblemInjuryMissing',
        stray_injury: 'tProblemStrayInjury',
    };

    let sheet = $derived(data.sheet);
    let played = $derived(sheet.status === 'played');
    let league = $derived(page.params.league ?? '');

    let draft = $state(untrack(() => matchDraft(data.sheet)));
    let side = $state<MatchSide>('home');
    let savedAt = $state<Date | null>(null);
    let ready = $state(false);

    let problems = $derived(draftProblems(draft));

    const playerOf = (name: MatchSide, uid: string) =>
        sheet[name].players.find(player => player.uid === uid);

    const describe = (problem: DraftProblem): string => {
        if (problem.kind === 'fans_roll' || problem.kind === 'mvp')
            return i18n.t(PROBLEM_LABELS[problem.kind], {
                side: i18n.t(SIDE_LABELS[problem.side]),
            });

        const player = playerOf(problem.side, problem.player);

        return i18n.t(PROBLEM_LABELS[problem.kind], {
            number: player?.number ?? 0,
            name: player?.name ?? '',
        });
    };

    onMount(() => {
        if (!played)
            draft = restoreDraft(window.localStorage.getItem(draftKey(sheet.matchUid)), draft, {
                casualties: data.casualties,
                characteristics: data.characteristics,
            });

        ready = true;
    });

    $effect(() => {
        const payload = JSON.stringify(draft);

        if (!ready) return;

        if (played || form?.reported) {
            window.localStorage.removeItem(draftKey(sheet.matchUid));
            savedAt = null;
            return;
        }

        window.localStorage.setItem(draftKey(sheet.matchUid), payload);
        savedAt = new Date();
    });
</script>

<div class="flex flex-col gap-5">
    <FormMessage message={form?.message} />

    <Card padded={false} banner>
        <div class="flex flex-wrap items-center gap-5.5 px-5 py-5">
            <div class="min-w-55 flex-1">
                <p class="kicker text-accent">
                    {i18n.t('tRoundLabel', { n: sheet.round })}
                </p>
                <PageTitle title={i18n.t('tReportResult')} variant="banner" class="mt-2.25" />
                <p class="kicker mt-2.5">
                    {sheet.home.teamName} · {sheet.away.teamName}
                </p>
            </div>

            <div
                class="flex items-center gap-3.5 rounded-tile border border-hairline-strong
                    bg-white/3 px-4.5 py-3"
            >
                {#each SIDES as name (name)}
                    {#if name === 'away'}
                        <span class="stat-figure text-ink-faint">–</span>
                    {/if}
                    <div class="text-center">
                        <div class="stat-figure text-figure/none font-semibold text-ink">
                            {sideTally(draft[name], 'touchdowns')}
                        </div>
                        <div class="kicker mt-1.5 max-w-24 truncate">{sheet[name].teamName}</div>
                    </div>
                {/each}
            </div>

            {#if sheet.status === 'reported'}
                <StatusBadge label={i18n.t('tResultPending')} tone="warn" />
            {:else if played}
                <StatusBadge label={i18n.t('tResultApproved')} tone="positive" />
            {/if}
        </div>

        <div
            class="flex flex-col gap-1.25 border-t border-rule px-5 pb-3.5 pt-2.5 text-note
                text-ink-muted"
        >
            <p>{i18n.t('tResultDerivedNote')}</p>
            {#if !played}
                <p class="flex items-center gap-1.75">
                    <span
                        class="size-1.75 flex-none rounded-chip
                            {savedAt ? 'bg-positive-light' : 'bg-ink-faint'}"
                    ></span>
                    {savedAt
                        ? i18n.t('tResultDraftSaved', {
                            time: i18n.formatDate(savedAt, {
                                hour: '2-digit',
                                minute: '2-digit',
                            }),
                        })
                        : i18n.t('tResultDraftIdle')}
                </p>
            {/if}
        </div>
    </Card>

    <div class="flex flex-wrap gap-2">
        {#each SIDES as name (name)}
            <button
                type="button"
                aria-pressed={side === name}
                onclick={() => (side = name)}
                class="flex flex-col items-start gap-1 rounded-tile border px-3.75 py-2.75
                    text-left transition-colors
                    {side === name
                        ? 'border-accent-edge bg-accent-soft text-ink'
                        : 'border-hairline-strong bg-card text-ink-muted hover:border-ink/30'}"
            >
                <span class="text-panel font-semibold">{sheet[name].teamName}</span>
                <span class="kicker">
                    {i18n.t(SIDE_LABELS[name])} · {i18n.t('tTouchdownCount', {
                        count: sideTally(draft[name], 'touchdowns'),
                    })}
                </span>
            </button>
        {/each}
    </div>

    <form method="POST" action="?/report" use:enhance class="flex flex-col gap-5">
        {#key side}
            <MatchResultSide
                team={sheet[side]}
                bind:draft={draft[side]}
                casualties={data.casualties}
                characteristics={data.characteristics}
                disabled={played}
            />
        {/key}

        {#each SIDES as name (name)}
            <input type="hidden" name="{name}:attendance" value={draft[name].attendance} />
            <input type="hidden" name="{name}:roll" value={draft[name].fansRoll ?? ''} />
            {#if draft[name].noStalling}
                <input type="hidden" name="{name}:stalling" value="on" />
            {/if}
            {#if draft[name].mvp}
                <input type="hidden" name="mvp:{name}" value={draft[name].mvp} />
            {/if}

            {#each sheet[name].players as player (player.uid)}
                <input type="hidden" name="player" value={player.uid} />
                {#each TALLY_KEYS as key (key)}
                    <input
                        type="hidden"
                        name="p:{player.uid}:{FIELDS[key]}"
                        value={draft[name].players[player.uid][key]}
                    />
                {/each}
                <input
                    type="hidden"
                    name="cas:{player.uid}"
                    value={draft[name].players[player.uid].casualty}
                />
                <input
                    type="hidden"
                    name="inj:{player.uid}"
                    value={draft[name].players[player.uid].injury}
                />
            {/each}
        {/each}

        <div
            class="flex flex-wrap items-center gap-3.5 rounded-card border border-hairline bg-card
                px-4 py-3.5"
        >
            <div class="min-w-0 flex-1">
                <p
                    class="text-note font-semibold
                        {problems.length ? 'text-warn' : 'text-positive-light'}"
                >
                    {problems.length
                        ? i18n.t('tResultProblems', { count: problems.length })
                        : i18n.t('tResultReady')}
                </p>
                {#if problems.length}
                    <ul class="mt-1 flex flex-col gap-0.5">
                        {#each problems as problem, index (index)}
                            <li class="text-note text-ink-muted">{describe(problem)}</li>
                        {/each}
                    </ul>
                {/if}
            </div>

            <div class="flex flex-wrap gap-2.25">
                <a
                    href={resolve('/leagues/[league]/schedule', { league })}
                    class={buttonClass('secondary', 'md')}
                >{i18n.t('tBackToSchedule')}</a>
                <Button disabled={played || problems.length > 0}>
                    {i18n.t('tResultSubmit')}
                </Button>
            </div>
        </div>
    </form>
</div>
