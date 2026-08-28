<script lang="ts">
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import EmptyCard from '$lib/components/ui/emptyCard.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import FormMessage from '$lib/components/ui/formMessage.svelte';
    import ListRow from '$lib/components/ui/listRow.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import SelectMenu from '$lib/components/ui/selectMenu.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';
    import TableHead from '$lib/components/ui/tableHead.svelte';
    import PositionStats from '$lib/components/positionStats.svelte';
    import SkillChips from '$lib/components/skillChips.svelte';
    import SkillDetail from '$lib/components/skillDetail.svelte';
    import TeamStat from '$lib/components/teamStat.svelte';
    import { buttonClass } from '$lib/components/ui/buttonStyles';

    import type { PlayerStatus } from '$lib/server/db/query/matchSheet';
    import type { Tone } from '$lib/types/league';
    import type { TranslationKey } from '$lib/i18n';
    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    const STATUS: Record<PlayerStatus, { key: TranslationKey, tone: Tone }> = {
        ok: { key: 'tStatusOk', tone: 'positive' },
        missing: { key: 'tStatusMissing', tone: 'warn' },
        niggling: { key: 'tStatusNiggling', tone: 'warn' },
        dead: { key: 'tStatusDead', tone: 'danger' },
    };

    let sheet = $derived(data.sheet);
    let fixture = $derived(data.fixture);
    let league = $derived(page.params.league ?? '');

    let overrides = $state<Record<string, boolean>>({});
    let openSkill = $state<string | null>(null);
    let journeymanChoice = $state('');

    let journeymanOptions = $derived(sheet?.journeymen.options ?? []);
    let journeymanPosition = $derived(journeymanChoice || journeymanOptions[0]?.position || '');

    let defaults = $derived.by(() => {
        const submitted = new Set(fixture?.lineup ?? []);
        const next: Record<string, boolean> = {};
        let auto = 0;

        for (const player of sheet?.squad ?? []) {
            const take = submitted.size
                ? submitted.has(player.uid)
                : player.selectable && auto < (sheet?.maxPlayers ?? 16);
            next[player.uid] = take;
            if (take) auto += 1;
        }

        return next;
    });

    let selected = $derived({ ...defaults, ...overrides });

    let picked = $derived(Object.keys(selected).filter(uid => selected[uid]));
    let count = $derived(picked.length);
    let short = $derived(count < (sheet?.minPlayers ?? 11));

    let submitBlocker = $derived.by(() => {
        if (!fixture) return i18n.t('tSheetNeedsFixture');
        if (fixture.locked) return i18n.t('tSheetLocked');
        if (short || count > (sheet?.maxPlayers ?? 16)) return i18n.t('tSheetSquadSize');
        return undefined;
    });

    let valueGap = $derived(fixture && sheet ? fixture.opponentValue - sheet.value : 0);

    let squadColumns = $derived([
        { label: '' },
        { label: i18n.t('tColPlayer') },
        { label: 'MA', align: 'center' as const },
        { label: 'ST', align: 'center' as const },
        { label: 'AG', align: 'center' as const },
        { label: 'PA', align: 'center' as const },
        { label: 'AV', align: 'center' as const },
        { label: i18n.t('tSkills') },
        { label: 'SPP', align: 'right' as const },
        { label: i18n.t('tColStatus'), align: 'right' as const },
    ]);

    const toggle = (uid: string) => {
        overrides = { ...overrides, [uid]: !selected[uid] };
    };
</script>

{#if !sheet}
    <div class="flex flex-col gap-5">
        <PageTitle title={i18n.t('tMatchSheet')} />
        <EmptyCard title={i18n.t('tNoTeamInLeague')}>
            {#snippet actions()}
                <a
                    href={resolve('/leagues/[league]/teams/new', { league })}
                    class={buttonClass()}
                >{i18n.t('tCreateTeam')}</a>
            {/snippet}
        </EmptyCard>
    </div>
{:else}
    <div class="flex flex-col gap-5">
        <FormMessage message={form?.message} />

        <Card padded={false} banner>
            <div class="flex flex-wrap items-center gap-5.5 px-5 py-5">
                <div class="min-w-55 flex-1">
                    {#if fixture}
                        <p class="kicker text-accent">
                            {i18n.t('tNextFixture')} · {i18n.t('tRoundLabel', {
                                n: fixture.round,
                            })}{#if fixture.kickoffAt} · {i18n.formatDate(fixture.kickoffAt, {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}{/if}
                        </p>
                    {:else}
                        <p class="kicker text-accent">{i18n.t('tNoFixtureYet')}</p>
                    {/if}

                    <PageTitle title={i18n.t('tMatchSheet')} variant="banner" class="mt-2.25" />

                    <p class="kicker mt-2.5">
                        {sheet.teamName}{#if fixture} · {i18n.t(
                            fixture.home ? 'tVersusHome' : 'tVersusAway',
                            { team: fixture.opponentName },
                        )} · {i18n.t('tTvPair', {
                            own: i18n.formatGold(sheet.value),
                            opponent: i18n.formatGold(fixture.opponentValue),
                        })}{/if}
                    </p>
                </div>

                <div class="flex flex-wrap gap-2">
                    <TeamStat value={i18n.formatGold(sheet.value)} label={i18n.t('tTeamValue')} />
                    <TeamStat value={i18n.formatGold(sheet.treasury)} label={i18n.t('tTreasury')} />
                    <TeamStat value={String(sheet.dedicatedFans)} label={i18n.t('tFans')} />
                    {#if fixture}
                        <TeamStat
                            value={`${valueGap > 0 ? '+' : ''}${i18n.formatGold(valueGap)}`}
                            label={i18n.t('tTvGap')}
                        />
                    {/if}
                </div>
            </div>
        </Card>

        {#if sheet.journeymen.needed > 0 && journeymanOptions.length}
            <Card
                title={i18n.t('tJourneymen')}
                padded={false}
                class="border-warn/40"
            >
                {#snippet actions()}
                    <StatusBadge
                        label={i18n.t('tJourneymenCount', { count: sheet.journeymen.needed })}
                        tone="warn"
                    />
                {/snippet}

                <form
                    method="POST"
                    action="?/journeymen"
                    use:enhance
                    class="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5"
                >
                    <p class="min-w-55 flex-1 text-note text-ink-muted">
                        {i18n.t('tJourneymenRule', {
                            count: sheet.journeymen.needed,
                            min: sheet.minPlayers,
                        })}
                    </p>

                    <input type="hidden" name="position" value={journeymanPosition} />

                    {#if journeymanOptions.length > 1}
                        <SelectMenu
                            options={journeymanOptions.map(option => ({
                                value: option.position,
                                label: option.label,
                            }))}
                            value={journeymanPosition}
                            onchange={next => (journeymanChoice = next)}
                            label={i18n.t('tJourneymenProfile')}
                        />
                    {:else}
                        <span class="text-label font-semibold text-ink">
                            {journeymanOptions[0].label}
                        </span>
                    {/if}

                    <Button size="sm">{i18n.t('tJourneymenTake')}</Button>
                </form>
            </Card>
        {/if}

        <Card title={i18n.t('tAvailability')} padded={false}>
            {#snippet actions()}
                <StatusBadge
                    label={i18n.t('tSquadCount', { count, max: sheet.maxPlayers })}
                    tone="danger"
                />
                <span class="stat-figure text-micro {short ? 'text-warn' : 'text-ink-faint'}">
                    {short ? i18n.t('tSquadShort') : i18n.t('tSquadLegalSheet')}
                </span>
            {/snippet}

            <TableHead
                columns={squadColumns}
                py="py-2.75"
                class="squad-grid hidden bg-white/1.5 lg:grid"
            />

            {#each sheet.squad as player (player.uid)}
                {@const taken = Boolean(selected[player.uid])}
                <div
                    class="border-b border-rule pb-2.5 transition-opacity
                        {taken ? '' : 'opacity-45'} {player.status === 'ok' ? '' : 'injured-mark'}"
                >
                    <div class="squad-grid items-center gap-2.5 px-4 pt-3 pb-2 sm:px-5">
                        <button
                            type="button"
                            role="checkbox"
                            aria-checked={taken}
                            aria-label={player.name}
                            disabled={!player.selectable}
                            onclick={() => toggle(player.uid)}
                            class="stat-figure flex size-5.5 flex-none items-center justify-center
                                rounded-badge border text-pip font-bold transition-colors
                                disabled:opacity-30 {taken
                                    ? 'border-accent-edge bg-accent text-cream'
                                    : 'border-hairline-strong text-transparent hover:border-accent-edge'}"
                        >✓</button>

                        <div class="min-w-0">
                            <p class="truncate text-label font-semibold text-ink">
                                <span class="stat-figure text-ink-faint">#{player.number}</span>
                                {player.name}
                            </p>
                            <p class="mt-0.5 truncate text-note text-ink-faint">
                                {player.position} · LV {player.level}{#if player.journeyman} · {i18n.t('tJourneyman')}{/if}<span
                                    class="lg:hidden"
                                > · {player.spp} SPP</span>
                            </p>
                        </div>

                        <div class="hidden lg:contents">
                            <PositionStats
                                move={player.move}
                                strength={player.strength}
                                agility={player.agility}
                                passing={player.passing}
                                armour={player.armour}
                            />
                        </div>

                        {#if player.skills.length}
                            <div
                                class="order-3 col-span-full mt-2 flex flex-wrap gap-1.5
                                    lg:order-0 lg:col-span-1 lg:mt-0 lg:min-w-0"
                            >
                                <SkillChips
                                    skills={player.skills}
                                    prefix={player.uid}
                                    bind:open={openSkill}
                                    dense
                                />
                            </div>
                        {:else}
                            <div class="hidden lg:block"></div>
                        {/if}

                        <span
                            class="stat-figure hidden text-right text-note font-semibold text-accent
                                lg:block"
                        >{player.spp}</span>

                        <StatusBadge
                            class="justify-self-end"
                            label={i18n.t(STATUS[player.status].key)}
                            tone={STATUS[player.status].tone}
                        />
                    </div>

                    <p
                        class="stat-figure px-4 text-note text-ink-muted sm:px-5 lg:hidden"
                    >{player.stats}</p>

                    <div class="px-4 sm:px-5">
                        <SkillDetail
                            skills={player.skills}
                            prefix={player.uid}
                            open={openSkill}
                            dense
                        />
                    </div>
                </div>
            {:else}
                <EmptyState title={i18n.t('tNoTeams')} />
            {/each}

            <form
                method="POST"
                action="?/submit"
                use:enhance
                class="flex flex-wrap items-center gap-2.25 px-4 py-3.75 sm:px-5"
            >
                {#if fixture}
                    <input type="hidden" name="match" value={fixture.matchUid} />
                    {#each picked as uid (uid)}
                        <input type="hidden" name="player" value={uid} />
                    {/each}
                {/if}

                <Button disabled={Boolean(submitBlocker)} title={submitBlocker}>
                    {i18n.t('tSubmitSheet')}
                </Button>

                <span class="text-note text-ink-faint">{i18n.t('tLocks')}</span>

                {#if fixture?.lineup.length}
                    <StatusBadge
                        label={i18n.t('tSheetOnFile', { count: fixture.lineup.length })}
                        tone="positive"
                    />
                    <a
                        href={resolve('/leagues/[league]/matches/[match]/result', {
                            league,
                            match: fixture.matchUid,
                        })}
                        class={buttonClass('secondary', 'sm')}
                    >{i18n.t('tReportResult')}</a>
                {/if}
            </form>
        </Card>

        <div class="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] xl:items-start">
            <Card title={i18n.t('tLevelUps')} padded={false}>
                {#snippet actions()}
                    {#if sheet.levelUps.length}
                        <StatusBadge label={String(sheet.levelUps.length)} tone="danger" />
                    {/if}
                {/snippet}

                {#each sheet.levelUps as candidate (candidate.uid)}
                    <ListRow py="py-3.5">
                        <div class="flex flex-wrap items-baseline gap-2.25">
                            <p class="text-label font-semibold text-ink">{candidate.name}</p>
                            <p class="text-note text-ink-faint">{candidate.position}</p>
                        </div>
                        <p class="mt-1 text-note text-ink-muted">
                            {i18n.t('tLevelUpNote', {
                                spp: candidate.spp,
                                cost: candidate.nextCost,
                            })}
                        </p>
                    </ListRow>
                {:else}
                    <EmptyState title={i18n.t('tNoLevelUps')} />
                {/each}
            </Card>

            <div class="flex flex-col gap-4">
                <Card title={i18n.t('tRecruit')} padded={false}>
                    {#snippet actions()}
                        <span class="stat-figure text-micro text-ink-muted">
                            {i18n.t('tTreasury')} {i18n.formatGold(sheet.treasury)}
                        </span>
                    {/snippet}

                    {#each sheet.recruits as option (option.position)}
                        <form
                            method="POST"
                            action="?/hire"
                            use:enhance
                            class="flex items-center gap-3 border-b border-rule px-4 py-3 sm:px-5"
                        >
                            <input type="hidden" name="position" value={option.position} />
                            <input type="hidden" name="label" value={option.label} />

                            <span class="min-w-0 flex-1">
                                <span class="block truncate text-label text-ink">{option.label}</span>
                                <span class="mt-0.5 block text-micro text-ink-faint">
                                    {i18n.t('tSlotsLeft', { count: option.left })}
                                </span>
                            </span>

                            <span class="stat-figure text-body font-semibold text-ink/70">
                                {i18n.formatGold(option.cost)}
                            </span>

                            <Button
                                size="sm"
                                variant="secondary"
                                disabled={!option.affordable
                                    || sheet.squad.length >= sheet.maxPlayers}
                            >{i18n.t('tHire')}</Button>
                        </form>
                    {:else}
                        <EmptyState title={i18n.t('tNoTeams')} />
                    {/each}
                </Card>

                <Card title={i18n.t('tInducements')} padded={false}>
                    {#snippet actions()}
                        {#if valueGap > 0}
                            <span class="stat-figure text-micro text-ink-muted">
                                {i18n.t('tInducementsFromGap', {
                                    value: i18n.formatGold(valueGap),
                                })}
                            </span>
                        {/if}
                    {/snippet}

                    <EmptyState title={i18n.t('tInducementsNote')} />
                </Card>
            </div>
        </div>
    </div>
{/if}
