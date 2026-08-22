<script lang="ts">
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';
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
    let league = $derived(page.params.league ?? '');

    let selected = $state<Record<string, boolean>>({});

    $effect(() => {
        const squad = data.sheet?.squad ?? [];
        if (Object.keys(selected).length) return;

        const next: Record<string, boolean> = {};
        let picked = 0;
        for (const player of squad) {
            const take = player.selectable && picked < (data.sheet?.maxPlayers ?? 16);
            next[player.uid] = take;
            if (take) picked += 1;
        }
        selected = next;
    });

    let count = $derived(Object.values(selected).filter(Boolean).length);
    let short = $derived(count < (sheet?.minPlayers ?? 11));

    const toggle = (uid: string) => {
        selected = { ...selected, [uid]: !selected[uid] };
    };
</script>

{#if !sheet}
    <div class="flex flex-col gap-5">
        <PageTitle title={i18n.t('tMatchSheet')} />
        <Card padded={false} banner>
            <EmptyState title={i18n.t('tNoTeamInLeague')}>
                {#snippet actions()}
                    <a
                        href={resolve('/leagues/[league]/teams/new', { league })}
                        class={buttonClass()}
                    >{i18n.t('tCreateTeam')}</a>
                {/snippet}
            </EmptyState>
        </Card>
    </div>
{:else}
    <div class="flex flex-col gap-5">
        {#if form?.message}
            <p
                class="rounded-control border border-hairline-strong bg-white/4 px-3 py-2
                    text-body text-ink/80"
                role="status"
            >{form.message}</p>
        {/if}

        <Card padded={false} banner>
            <div class="flex flex-wrap items-center gap-5.5 px-5 py-5">
                <div class="min-w-55 flex-1">
                    <p class="kicker text-accent">{i18n.t('tNoFixtureYet')}</p>
                    <PageTitle title={i18n.t('tMatchSheet')} variant="banner" class="mt-2.25" />
                    <p class="kicker mt-2.5">{sheet.teamName}</p>
                </div>

                <div class="flex flex-wrap gap-2">
                    <TeamStat value={i18n.formatGold(sheet.value)} label={i18n.t('tTeamValue')} />
                    <TeamStat value={i18n.formatGold(sheet.treasury)} label={i18n.t('tTreasury')} />
                    <TeamStat value={String(sheet.dedicatedFans)} label={i18n.t('tFans')} />
                </div>
            </div>
        </Card>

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

            {#each sheet.squad as player (player.uid)}
                <div
                    class="flex flex-wrap items-center gap-3 border-b border-rule px-4 py-2.75
                        sm:px-5 {player.status === 'ok' ? '' : 'bg-warn/4'}"
                >
                    <button
                        type="button"
                        role="checkbox"
                        aria-checked={Boolean(selected[player.uid])}
                        aria-label={player.name}
                        disabled={!player.selectable}
                        onclick={() => toggle(player.uid)}
                        class="stat-figure flex size-5 flex-none items-center justify-center
                            rounded-chip border text-pip font-bold transition-colors
                            disabled:opacity-30 {selected[player.uid]
                                ? 'border-accent bg-accent text-cream'
                                : 'border-hairline-strong text-transparent hover:border-accent-edge'}"
                    >✓</button>

                    <span class="stat-figure w-5 flex-none text-note text-ink-faint">
                        {player.number}
                    </span>

                    <span class="min-w-40 shrink grow basis-45">
                        <span class="block truncate text-label font-semibold text-ink">
                            {player.name}
                        </span>
                        <span class="mt-0.5 block truncate text-note text-ink-faint">
                            {player.position} · LV {player.level}
                        </span>
                    </span>

                    <span class="stat-figure hidden text-note text-ink/60 lg:block">
                        {player.stats}
                    </span>

                    <span class="hidden min-w-0 flex-1 truncate text-note text-ink-muted xl:block">
                        {player.skills.join(', ')}
                    </span>

                    <span class="stat-figure hidden text-note font-semibold text-accent sm:block">
                        {player.spp} SPP
                    </span>

                    <StatusBadge
                        label={i18n.t(STATUS[player.status].key)}
                        tone={STATUS[player.status].tone}
                    />
                </div>
            {:else}
                <EmptyState title={i18n.t('tNoTeams')} />
            {/each}

            <div class="flex flex-wrap items-center gap-2.25 px-4 py-3.75 sm:px-5">
                <Button disabled title={i18n.t('tSheetNeedsFixture')}>
                    {i18n.t('tSubmitSheet')}
                </Button>
                <span class="text-note text-ink-faint">{i18n.t('tLocks')}</span>
            </div>
        </Card>

        <div class="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] xl:items-start">
            <Card title={i18n.t('tLevelUps')} padded={false}>
                {#each sheet.levelUps as candidate (candidate.uid)}
                    <div class="border-b border-rule px-4 py-3.5 sm:px-5">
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
                    </div>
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
                    <EmptyState title={i18n.t('tInducementsNote')} />
                </Card>
            </div>
        </div>
    </div>
{/if}
