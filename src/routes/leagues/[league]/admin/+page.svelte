<script lang="ts">
    import { enhance } from '$app/forms';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatTile from '$lib/components/ui/statTile.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';

    import type { TranslationKey } from '$lib/i18n';
    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    let open = $state<Record<string, boolean>>({});
    let resolving = $state<Record<string, boolean>>({});

    const DETAIL_LABELS: Record<string, TranslationKey> = {
        submittedBy: 'dSubmittedBy',
        roster: 'dRoster',
        coach: 'dCoach',
        players: 'dPlayers',
        rerolls: 'dRerolls',
        teamValue: 'dTeamValue',
        treasury: 'dTreasury',
    };

    const KIND_TONE: Record<string, 'danger' | 'warn' | 'positive' | 'neutral'> = {
        roster: 'positive',
        transfer: 'neutral',
        result: 'warn',
        sanction: 'danger',
    };

    let rules = $derived([
        {
            label: i18n.t('tTvCap'),
            value: i18n.formatGold(data.tvCap),
            on: true,
        },
        {
            label: i18n.t('tLeagueVisibility'),
            value: i18n.t(data.visibility === 'public' ? 'tPublic' : 'tPrivate'),
            on: data.visibility === 'public',
        },
        {
            label: i18n.t('tOpponentRosters'),
            value: i18n.t(data.opponentRostersVisible ? 'tVisible' : 'tHidden'),
            on: data.opponentRostersVisible,
        },
        {
            label: i18n.t('tJoining'),
            value: i18n.t(data.joinMode === 'open' ? 'tOpen' : 'tInviteApproval'),
            on: data.joinMode === 'open',
        },
    ]);
</script>

<div class="flex flex-col gap-5.5">
    <PageTitle title={i18n.t('tLeagueAdmin')} kicker={data.leagueName} kickerTone="accent">
        {#snippet actions()}
            <Button variant="secondary" size="sm" disabled title={i18n.t('tNotImplemented')}>
                {i18n.t('tSeasonSettings')}
            </Button>
            <Button size="sm" disabled title={i18n.t('tNotImplemented')}>
                {i18n.t('tAdvanceRound')}
            </Button>
        {/snippet}
    </PageTitle>

    {#if form?.message}
        <p
            class="rounded-control border border-positive/40 bg-positive/12 px-3 py-2
                text-body text-positive-light"
            role="status"
        >{form.message}</p>
    {/if}

    <div class="grid grid-cols-[repeat(auto-fit,minmax(9.375rem,1fr))] gap-3">
        <StatTile label={i18n.t('tActiveTeams')} value={data.stats.activeTeams} />
        <StatTile label={i18n.t('tPendingItems')} value={data.stats.pending} />
        <StatTile label={i18n.t('tResultsDisputed')} value={data.stats.disputed} />
        <StatTile label={i18n.t('tDraftTeams')} value={data.stats.draftTeams} />
    </div>

    <div class="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:items-start">
        <Card title={i18n.t('tApprovalQueue')} padded={false}>
            {#snippet actions()}
                <StatusBadge
                    label={i18n.t('tPendingBadge', { count: data.queue.length })}
                    tone="danger"
                />
            {/snippet}

            {#each data.queue as item (item.uid)}
                <div
                    class="flex flex-wrap items-center gap-3 border-b border-rule px-4 py-3.5
                        transition-colors sm:px-5 {resolving[item.uid] ? 'opacity-45' : ''}"
                >
                    <StatusBadge label={item.type} tone={KIND_TONE[item.type] ?? 'neutral'} />

                    <div class="min-w-55 shrink grow basis-60">
                        <p class="text-label font-semibold text-ink">{item.title}</p>
                        {#if item.summary}
                            <p class="mt-0.75 text-help leading-relaxed text-ink-muted">
                                {item.summary}
                            </p>
                        {/if}
                    </div>

                    <span class="stat-figure flex-none text-micro text-ink-faint">
                        {i18n.formatDate(item.createdAt)}
                    </span>

                    <button
                        type="button"
                        aria-label={i18n.t('tToggleDetails')}
                        aria-expanded={Boolean(open[item.uid])}
                        onclick={() => (open = { ...open, [item.uid]: !open[item.uid] })}
                        class="stat-figure flex size-5.5 flex-none items-center justify-center
                            rounded-chip border border-hairline-strong text-note text-ink-muted
                            transition-colors hover:border-accent-edge hover:text-accent"
                    >{open[item.uid] ? '▴' : '▾'}</button>

                    <div class="flex flex-none gap-1.5">
                        <form
                            method="POST"
                            action="?/approve"
                            use:enhance={() => {
                                resolving = { ...resolving, [item.uid]: true };
                                return async ({ update }) => {
                                    await update();
                                    resolving = { ...resolving, [item.uid]: false };
                                };
                            }}
                        >
                            <input type="hidden" name="approval" value={item.uid} />
                            <Button variant="positive" size="sm" disabled={resolving[item.uid]}>
                                {i18n.t('tApprove')}
                            </Button>
                        </form>

                        <form
                            method="POST"
                            action="?/reject"
                            use:enhance={() => {
                                resolving = { ...resolving, [item.uid]: true };
                                return async ({ update }) => {
                                    await update();
                                    resolving = { ...resolving, [item.uid]: false };
                                };
                            }}
                        >
                            <input type="hidden" name="approval" value={item.uid} />
                            <Button variant="danger" size="sm" disabled={resolving[item.uid]}>
                                {i18n.t('tReject')}
                            </Button>
                        </form>
                    </div>

                    {#if open[item.uid]}
                        <div
                            class="grid w-full grid-cols-[repeat(auto-fit,minmax(12.5rem,1fr))]
                                gap-2.5 gap-x-5.5 border-t border-rule bg-white/1.5 px-0 pt-3"
                        >
                            {#each item.details as detail (detail.key)}
                                <div>
                                    <p class="kicker">
                                        {DETAIL_LABELS[detail.key]
                                            ? i18n.t(DETAIL_LABELS[detail.key])
                                            : detail.key}
                                    </p>
                                    <p class="mt-1 text-body text-ink/75">{detail.value}</p>
                                </div>
                            {/each}
                        </div>
                    {/if}
                </div>
            {:else}
                <EmptyState title={i18n.t('tQueueEmpty')} />
            {/each}

            {#snippet footer()}
                {i18n.t('tQueueFooter')}
            {/snippet}
        </Card>

        <div class="flex flex-col gap-4">
            <Card title={i18n.t('tRuleSet')} padded={false}>
                {#each rules as rule (rule.label)}
                    <div class="flex items-center gap-3 border-b border-rule px-4 py-3 sm:px-5">
                        <div class="min-w-0 flex-1">
                            <p class="text-label text-ink">{rule.label}</p>
                            <p class="mt-0.5 text-note text-ink-faint">{rule.value}</p>
                        </div>
                        <StatusBadge
                            label={rule.on ? 'ON' : 'OFF'}
                            tone={rule.on ? 'danger' : 'neutral'}
                        />
                    </div>
                {/each}
            </Card>

            <Card title={i18n.t('tAuditLog')} padded={false}>
                {#each data.audit as entry (entry.uid)}
                    <div class="flex items-start gap-2.75 border-b border-rule px-4 py-2.75 sm:px-5">
                        <span class="mt-1.5 size-1.25 flex-none rounded-pill bg-white/25"></span>
                        <div class="min-w-0 flex-1">
                            <p class="text-body leading-relaxed text-ink/72">{entry.message}</p>
                            <p class="stat-figure mt-0.75 text-micro text-ink-faint">
                                {i18n.formatDate(entry.createdAt, {
                                    day: '2-digit',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                            </p>
                        </div>
                    </div>
                {:else}
                    <EmptyState title={i18n.t('tAuditEmpty')} />
                {/each}
            </Card>
        </div>
    </div>
</div>
