<script lang="ts">
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import FormMessage from '$lib/components/ui/formMessage.svelte';
    import IconButton from '$lib/components/ui/iconButton.svelte';
    import ListRow from '$lib/components/ui/listRow.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatTile from '$lib/components/ui/statTile.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';
    import { chipClass } from '$lib/components/ui/chipStyles';

    import type { ButtonVariant } from '$lib/components/ui/buttonStyles';
    import type { SideSheet } from '$lib/server/db/query/match';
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

    let sheets = $derived(data.sheets);

    let sides = $derived((sheets?.fixtures ?? [])
        .flatMap(fixture => [fixture.home, fixture.away]));

    let awaiting = $derived(sides.filter(side => !side.players.length).length);

    let league = $derived(page.params.league ?? '');

    let inviteUrl = $derived(data.invite ? `${page.url.origin}/join/${data.invite.token}` : '');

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

{#snippet chevron(key: string)}
    <IconButton
        aria-label={i18n.t('tToggleDetails')}
        aria-expanded={Boolean(open[key])}
        onclick={() => (open = { ...open, [key]: !open[key] })}
    >{open[key] ? '▴' : '▾'}</IconButton>
{/snippet}

{#snippet resolveAction(uid: string, action: string, variant: ButtonVariant, label: string)}
    <form
        method="POST"
        {action}
        use:enhance={() => {
            resolving = { ...resolving, [uid]: true };
            return async ({ update }) => {
                await update();
                resolving = { ...resolving, [uid]: false };
            };
        }}
    >
        <input type="hidden" name="approval" value={uid} />
        <Button {variant} size="sm" disabled={resolving[uid]}>{label}</Button>
    </form>
{/snippet}

{#snippet side(entry: SideSheet)}
    {@const declared = entry.players.length}

    <div class="rounded-tile border border-hairline bg-white/2 px-3 py-2.5">
        <div class="flex items-center gap-2">
            <div class="min-w-0 flex-1">
                <p class="truncate text-body font-semibold text-ink">{entry.teamName}</p>
                <p class="mt-0.5 truncate text-micro text-ink-faint">{entry.coachName}</p>
            </div>

            {#if declared}
                {@render chevron(entry.teamUid)}
            {/if}

            <StatusBadge
                label={declared
                    ? i18n.t('tSheetDeclared', { count: declared })
                    : i18n.t('tSheetMissing')}
                tone={declared ? 'positive' : 'warn'}
            />
        </div>

        {#if open[entry.teamUid]}
            <ol class="mt-2.5 flex flex-col gap-1 border-t border-rule pt-2.5">
                {#each entry.players as player (player.uid)}
                    <li class="flex items-baseline gap-2">
                        <span class="stat-figure w-5 flex-none text-micro text-ink-faint">
                            {player.number}
                        </span>
                        <span class="min-w-0 flex-1 truncate text-body text-ink/80">
                            {player.name}
                        </span>
                        <span class="flex-none truncate text-micro text-ink-faint">
                            {player.position}
                        </span>
                    </li>
                {/each}
            </ol>
        {/if}
    </div>
{/snippet}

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

    <FormMessage message={form?.message} tone="positive" />

    <div class="grid grid-cols-[repeat(auto-fit,minmax(9.375rem,1fr))] gap-3">
        <StatTile label={i18n.t('tActiveTeams')} value={data.stats.activeTeams} />
        <StatTile label={i18n.t('tPendingItems')} value={data.stats.pending} />
        <StatTile label={i18n.t('tResultsDisputed')} value={data.stats.disputed} />
        <StatTile label={i18n.t('tDraftTeams')} value={data.stats.draftTeams} />
    </div>

    <div class="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:items-start">
        <div class="flex flex-col gap-4">
            <Card title={i18n.t('tApprovalQueue')} padded={false}>
                {#snippet actions()}
                    <StatusBadge
                        label={i18n.t('tPendingBadge', { count: data.queue.length })}
                        tone="danger"
                    />
                {/snippet}

                {#each data.queue as item (item.uid)}
                    <ListRow
                        py="py-3.5"
                        class="flex flex-wrap items-center gap-3 transition-colors
                            {resolving[item.uid] ? 'opacity-45' : ''}"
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

                        {#if item.team}
                            <a
                                href={resolve('/leagues/[league]/admin/teams/[team]', {
                                    league,
                                    team: item.team,
                                })}
                                class={chipClass()}
                            >{i18n.t('tDetails')}</a>
                        {:else}
                            {@render chevron(item.uid)}
                        {/if}

                        <div class="flex flex-none gap-1.5">
                            {@render resolveAction(
                                item.uid,
                                '?/approve',
                                'positive',
                                i18n.t('tApprove'),
                            )}
                            {@render resolveAction(
                                item.uid,
                                '?/reject',
                                'danger',
                                i18n.t('tReject'),
                            )}
                        </div>

                        {#if open[item.uid]}
                            <div class="w-full border-t border-rule pt-3">
                                <div
                                    class="grid grid-cols-[repeat(auto-fit,minmax(12.5rem,1fr))]
                                        gap-2.5 gap-x-5.5"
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
                            </div>
                        {/if}
                    </ListRow>
                {:else}
                    <EmptyState title={i18n.t('tQueueEmpty')} />
                {/each}

                {#snippet footer()}
                    {i18n.t('tQueueFooter')}
                {/snippet}
            </Card>

            <Card title={i18n.t('tRoundSheets')} padded={false}>
                {#snippet actions()}
                    {#if sheets}
                        <StatusBadge
                            label={i18n.t('tRoundLabel', { n: sheets.round })}
                            tone="neutral"
                        />
                        <StatusBadge
                            label={i18n.t(awaiting ? 'tSheetsAwaiting' : 'tSheetsAllIn', {
                                count: awaiting,
                            })}
                            tone={awaiting ? 'warn' : 'positive'}
                        />
                    {/if}
                {/snippet}

                {#each sheets?.fixtures ?? [] as fixture (fixture.matchUid)}
                    <ListRow py="py-3.5" class="last:border-b-0">
                        <div class="flex flex-wrap items-baseline gap-2">
                            <p class="text-label font-semibold text-ink">
                                {fixture.home.teamName} — {fixture.away.teamName}
                            </p>
                            {#if fixture.kickoffAt}
                                <p class="stat-figure text-micro text-ink-faint">
                                    {i18n.formatDate(fixture.kickoffAt, {
                                        day: '2-digit',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    })}
                                </p>
                            {/if}
                            {#if fixture.locked}
                                <StatusBadge label={i18n.t('tSheetsLockedBadge')} tone="danger" />
                            {/if}
                        </div>

                        <div class="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                            {@render side(fixture.home)}
                            {@render side(fixture.away)}
                        </div>
                    </ListRow>
                {:else}
                    <EmptyState title={i18n.t('tNoFixtures')} />
                {/each}
            </Card>
        </div>

        <div class="flex flex-col gap-4">
            <Card title={i18n.t('tInviteLink')}>
                <p class="text-note text-ink-muted">{i18n.t('tInviteLinkHelp')}</p>

                {#if data.invite}
                    <p
                        class="mt-3 rounded-field border border-hairline-strong bg-white/3 px-3 py-2.5
                            text-note break-all text-ink"
                    >{inviteUrl}</p>
                    <p class="mt-1.5 text-note text-ink-faint">
                        {i18n.t('tInviteExpiresOn', {
                            date: i18n.formatDate(data.invite.expiresAt, {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                            }),
                        })}
                    </p>
                {/if}

                <form method="POST" action="?/invite" use:enhance class="mt-3.5 flex gap-2.5">
                    <Button variant={data.invite ? 'secondary' : 'primary'}>
                        {i18n.t(data.invite ? 'tInviteRenew' : 'tInviteCreate')}
                    </Button>
                </form>
            </Card>

            <Card title={i18n.t('tRuleSet')} padded={false}>
                {#each rules as rule (rule.label)}
                    <ListRow class="flex items-center gap-3">
                        <div class="min-w-0 flex-1">
                            <p class="text-label text-ink">{rule.label}</p>
                            <p class="mt-0.5 text-note text-ink-faint">{rule.value}</p>
                        </div>
                        <StatusBadge
                            label={rule.on ? 'ON' : 'OFF'}
                            tone={rule.on ? 'danger' : 'neutral'}
                        />
                    </ListRow>
                {/each}
            </Card>

            <Card title={i18n.t('tAuditLog')} padded={false}>
                {#each data.audit as entry (entry.uid)}
                    <ListRow py="py-2.75" class="flex items-start gap-2.75">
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
                    </ListRow>
                {:else}
                    <EmptyState title={i18n.t('tAuditEmpty')} />
                {/each}
            </Card>
        </div>
    </div>
</div>
