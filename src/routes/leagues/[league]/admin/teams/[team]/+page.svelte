<script lang="ts">
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Breadcrumb, { crumbClass } from '$lib/components/ui/breadcrumb.svelte';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import FormMessage from '$lib/components/ui/formMessage.svelte';
    import ListRow from '$lib/components/ui/listRow.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatTile from '$lib/components/ui/statTile.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';
    import TableHead from '$lib/components/ui/tableHead.svelte';
    import PositionStats from '$lib/components/positionStats.svelte';
    import SkillChips from '$lib/components/skillChips.svelte';
    import SkillDetail from '$lib/components/skillDetail.svelte';

    import type { StaffKey } from '$lib/server/db/query/admin';
    import type { Tone } from '$lib/types/league';
    import type { TranslationKey } from '$lib/i18n';
    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    const STAFF_LABELS: Record<StaffKey, TranslationKey> = {
        rerolls: 'tTeamReroll',
        apothecary: 'tApothecary',
        cheerleaders: 'tCheerleaders',
        assistantCoaches: 'tAssistantCoaches',
        dedicatedFans: 'tDedicatedFans',
    };

    const STATUS: Record<string, { key: TranslationKey, tone: Tone }> = {
        active: { key: 'tActive', tone: 'positive' },
        pending: { key: 'tPending', tone: 'warn' },
        draft: { key: 'tDraft', tone: 'neutral' },
        archived: { key: 'tArchived', tone: 'neutral' },
    };

    let review = $derived(data.review);
    let sheet = $derived(review.sheet);
    let league = $derived(page.params.league ?? '');
    let status = $derived(STATUS[review.status] ?? STATUS.draft);

    let openSkill = $state<string | null>(null);

    let columns = $derived([
        { label: '#' },
        { label: i18n.t('tColPlayer') },
        { label: i18n.t('tColPos') },
        { label: 'MA', align: 'center' as const },
        { label: 'ST', align: 'center' as const },
        { label: 'AG', align: 'center' as const },
        { label: 'PA', align: 'center' as const },
        { label: 'AV', align: 'center' as const },
        { label: i18n.t('tSkills') },
        { label: i18n.t('tCost'), align: 'right' as const },
    ]);

    let totals = $derived([
        { label: i18n.t('tStartingRoster'), value: i18n.formatGold(sheet.squadCost), warn: false },
        { label: i18n.t('tRerollsStaff'), value: i18n.formatGold(sheet.staffCost), warn: false },
        {
            label: i18n.t('tSpent'),
            value: `${i18n.formatGold(sheet.spent)} / ${i18n.formatGold(sheet.budget)}`,
            warn: sheet.spent > sheet.budget,
        },
        { label: i18n.t('tTreasury'), value: i18n.formatGold(sheet.treasury), warn: false },
        { label: i18n.t('tTeamValue'), value: i18n.formatGold(sheet.teamValue), warn: false },
    ]);
</script>

<div class="flex flex-col gap-5">
    <Breadcrumb current={review.name}>
        <a
            href={resolve('/leagues/[league]/admin', { league })}
            class={crumbClass}
        >‹ {i18n.t('admin')}</a>
    </Breadcrumb>

    <FormMessage message={form?.message} tone="positive" />

    <PageTitle
        title={review.name}
        kicker={i18n.t('tTeamReview')}
        kickerTone="accent"
        subtitle="{review.roster} · {i18n.t('tCoachKicker', { name: review.coachName })}"
    >
        {#snippet actions()}
            {#if review.approvalUid}
                <form method="POST" action="?/approve" use:enhance>
                    <input type="hidden" name="approval" value={review.approvalUid} />
                    <Button variant="positive">{i18n.t('tApprove')}</Button>
                </form>
                <form method="POST" action="?/reject" use:enhance>
                    <input type="hidden" name="approval" value={review.approvalUid} />
                    <Button variant="danger">{i18n.t('tReject')}</Button>
                </form>
            {:else}
                <StatusBadge label={i18n.t(status.key)} tone={status.tone} />
            {/if}
        {/snippet}
    </PageTitle>

    <p class="text-note text-ink-faint">
        {#if review.approvalUid && review.submittedBy}
            {i18n.t('dSubmittedBy')} {review.submittedBy}{#if review.submittedAt} · {i18n.t(
                'tSubmittedOn',
                { date: i18n.formatDate(review.submittedAt) },
            )}{/if}
        {:else}
            {i18n.t('tNoPendingApproval')}
        {/if}
    </p>

    <div class="grid grid-cols-[repeat(auto-fit,minmax(9.375rem,1fr))] gap-3">
        <StatTile label={i18n.t('tColPlayer')} value={sheet.players.length} />
        <StatTile label={i18n.t('tTeamValue')} value={i18n.formatGold(sheet.teamValue)} />
        <StatTile label={i18n.t('tSpent')} value={i18n.formatGold(sheet.spent)} />
        <StatTile label={i18n.t('tTreasury')} value={i18n.formatGold(sheet.treasury)} />
    </div>

    <Card title={i18n.t('tStartingRoster')} padded={false}>
        {#snippet actions()}
            <span class="stat-figure text-micro text-ink-muted">
                {i18n.t('tPlayersCount', { count: sheet.players.length })}
            </span>
        {/snippet}

        <div class="overflow-x-auto">
            <div class="min-w-3xl">
                <TableHead {columns} class="approval-grid bg-white/1.5" />

                {#each sheet.players as player (player.uid)}
                    <ListRow py="py-2.5" class="approval-grid items-center gap-2.5">
                        <span class="stat-figure text-note text-ink-faint">{player.number}</span>
                        <span class="truncate text-label font-semibold text-ink">{player.name}</span>
                        <span class="truncate text-note text-ink-muted">{player.position}</span>

                        <PositionStats
                            move={player.move}
                            strength={player.strength}
                            agility={player.agility}
                            passing={player.passing}
                            armour={player.armour}
                        />

                        <div class="flex min-w-0 flex-wrap gap-1">
                            <SkillChips
                                skills={player.skills}
                                prefix={player.uid}
                                bind:open={openSkill}
                                dense
                            />
                        </div>

                        <span class="stat-figure text-right text-note text-ink/70">
                            {i18n.formatGold(player.cost)}
                        </span>

                        {#if openSkill?.startsWith(`${player.uid}:`)}
                            <div class="col-span-full">
                                <SkillDetail
                                    skills={player.skills}
                                    prefix={player.uid}
                                    open={openSkill}
                                    dense
                                />
                            </div>
                        {/if}
                    </ListRow>
                {:else}
                    <EmptyState title={i18n.t('tNoTeams')} />
                {/each}
            </div>
        </div>
    </Card>

    <div class="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Card title={i18n.t('tRerollsStaff')} padded={false}>
            {#snippet actions()}
                <span class="stat-figure text-micro text-ink-muted">
                    {i18n.formatGold(sheet.staffCost)}
                </span>
            {/snippet}

            {#each sheet.staff as line (line.key)}
                <ListRow class="flex items-center gap-3 last:border-b-0">
                    <span class="min-w-0 flex-1 truncate text-label text-ink">
                        {i18n.t(STAFF_LABELS[line.key])}
                    </span>
                    <span class="stat-figure text-micro text-ink-faint">
                        {line.count} × {i18n.formatGold(line.unit)}
                    </span>
                    <span class="stat-figure w-18 text-right text-body font-semibold text-ink/70">
                        {i18n.formatGold(line.cost)}
                    </span>
                </ListRow>
            {/each}
        </Card>

        <Card title={i18n.t('tTotal')} padded={false}>
            {#each totals as total (total.label)}
                <ListRow class="flex items-center justify-between gap-3 last:border-b-0">
                    <span class="text-label text-ink">{total.label}</span>
                    <span
                        class="stat-figure text-body font-semibold
                            {total.warn ? 'text-warn' : 'text-ink/70'}"
                    >{total.value}</span>
                </ListRow>
            {/each}
        </Card>
    </div>
</div>
