<script lang="ts">
    import { useI18n } from '$lib/i18n/context';
    import Card from '$lib/components/ui/card.svelte';
    import Disclosure from '$lib/components/ui/disclosure.svelte';
    import Field from '$lib/components/ui/field.svelte';
    import StatTile from '$lib/components/ui/statTile.svelte';
    import { TALLY_KEYS } from '$lib/utils/matchDraft';

    import type { ResultSide } from '$lib/server/db/query/matchResult';
    import type { CasualtyOutcome, Characteristic } from '$lib/server/rules/bb2025';
    import type { SideDraft, TallyKey } from '$lib/utils/matchDraft';
    import type { TranslationKey } from '$lib/i18n';

    interface Props {
        team: ResultSide
        draft: SideDraft
        casualties: CasualtyOutcome[]
        characteristics: Characteristic[]
        disabled?: boolean
    }

    let { team, draft = $bindable(), casualties, characteristics, disabled = false }: Props
        = $props();

    const i18n = useI18n();

    const CASUALTY_LABELS: Record<CasualtyOutcome, TranslationKey> = {
        badly_hurt: 'tCasualtyBadlyHurt',
        seriously_hurt: 'tCasualtySeriouslyHurt',
        serious_injury: 'tCasualtySeriousInjury',
        lasting_injury: 'tCasualtyLastingInjury',
        dead: 'tCasualtyDead',
    };

    const PANEL_LABELS: Record<TallyKey, TranslationKey> = {
        touchdowns: 'tPanelTouchdowns',
        completions: 'tPanelCompletions',
        deflections: 'tPanelDeflections',
        interceptions: 'tPanelInterceptions',
        casualties: 'tPanelCasualties',
    };

    const COLUMN_LABELS: Record<TallyKey, TranslationKey> = {
        touchdowns: 'tColTouchdowns',
        completions: 'tColCompletions',
        deflections: 'tColDeflections',
        interceptions: 'tColInterceptions',
        casualties: 'tColCasualties',
    };

    const DICE = [1, 2, 3, 4, 5, 6];

    const selectClass = 'w-full rounded-field border border-hairline-strong bg-card px-2.25 py-2'
        + ' text-note text-ink outline-none transition-colors focus:border-accent'
        + ' disabled:opacity-40';

    const stepClass = 'flex size-6 flex-none items-center justify-center rounded-chip'
        + ' stat-figure text-body transition-colors disabled:opacity-40';

    let openPanel = $state<TallyKey | null>(null);

    const total = (key: TallyKey): number =>
        team.players.reduce((sum, player) => sum + (draft.players[player.uid]?.[key] ?? 0), 0);

    const named = (key: TallyKey): string => team.players
        .filter(player => (draft.players[player.uid]?.[key] ?? 0) > 0)
        .map((player) => {
            const count = draft.players[player.uid][key];
            return count > 1 ? `${player.name} ×${count}` : player.name;
        })
        .join(', ');

    const bump = (uid: string, key: TallyKey, step: number) => {
        const line = draft.players[uid];
        line[key] = Math.max(0, line[key] + step);
    };

    const setCasualty = (uid: string, outcome: string) => {
        const line = draft.players[uid];
        const found = casualties.find(option => option === outcome);
        line.casualty = found ?? '';
        if (found !== 'lasting_injury') line.injury = '';
    };

    const setInjury = (uid: string, value: string) => {
        draft.players[uid].injury = characteristics.find(option => option === value) ?? '';
    };

    const flagged = (uid: string): boolean => {
        const line = draft.players[uid];
        return (line.casualty === 'lasting_injury' && !line.injury)
            || (line.casualty !== 'lasting_injury' && Boolean(line.injury));
    };
</script>

<Card title={team.teamName} kicker={team.coachName} padded={false}>
    {#snippet actions()}
        <div class="flex flex-wrap gap-2">
            <StatTile
                label={i18n.t('tPanelTouchdowns')}
                value={total('touchdowns')}
                class="min-w-20"
            />
            <StatTile
                label={i18n.t('tPanelCasualties')}
                value={total('casualties')}
                class="min-w-20"
            />
            <StatTile
                label={i18n.t('tPanelCompletions')}
                value={total('completions')}
                class="min-w-20"
            />
        </div>
    {/snippet}

    {#each TALLY_KEYS as key (key)}
        <Disclosure
            open={openPanel === key}
            onToggle={() => (openPanel = openPanel === key ? null : key)}
        >
            <span class="text-panel font-semibold text-ink">{i18n.t(PANEL_LABELS[key])}</span>

            <span
                class="min-w-0 flex-1 truncate text-note
                    {total(key) ? 'font-semibold text-ink' : 'text-ink-faint'}"
            >{total(key) ? named(key) : i18n.t('tAttribEmpty')}</span>

            {#snippet meta()}
                <span class="stat-figure text-note text-ink">{total(key)}</span>
            {/snippet}

            {#snippet panel()}
                <div
                    class="grid gap-1.75 border-b border-rule bg-white/2 px-4 py-3.5 sm:px-5
                        sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]"
                >
                    {#each team.players as player (player.uid)}
                        {@const count = draft.players[player.uid]?.[key] ?? 0}
                        <div
                            class="flex items-center gap-2 rounded-tile border px-2.75 py-2
                                {count
                                    ? 'border-accent-edge bg-accent-soft text-ink'
                                    : 'border-hairline-strong bg-white/2 text-ink/60'}"
                        >
                            <span class="stat-figure text-note opacity-50">#{player.number}</span>
                            <span class="min-w-0 flex-1 truncate text-body font-semibold">
                                {player.name}
                            </span>

                            {#if count}
                                <span class="stat-figure text-note text-accent">×{count}</span>
                                <button
                                    type="button"
                                    aria-label="−"
                                    {disabled}
                                    onclick={() => bump(player.uid, key, -1)}
                                    class="{stepClass} bg-white/7 text-ink/70 hover:bg-white/12
                                        hover:text-ink"
                                >−</button>
                            {/if}

                            <button
                                type="button"
                                aria-label="+"
                                {disabled}
                                onclick={() => bump(player.uid, key, 1)}
                                class="{stepClass} {count
                                    ? 'bg-accent/75 text-cream hover:bg-accent'
                                    : 'bg-white/7 text-ink/70 hover:bg-white/12 hover:text-ink'}"
                            >+</button>
                        </div>
                    {/each}
                </div>
            {/snippet}
        </Disclosure>
    {/each}

    <div class="hidden border-b border-rule px-4 py-2.75 sm:sheet-grid sm:px-5">
        <span class="kicker">{i18n.t('tColPlayer')}</span>
        {#each TALLY_KEYS as key (key)}
            <span class="kicker text-center">{i18n.t(COLUMN_LABELS[key])}</span>
        {/each}
        <span class="kicker">{i18n.t('tCasualty')}</span>
        <span class="kicker">{i18n.t('tLastingInjury')}</span>
    </div>

    {#each team.players as player (player.uid)}
        <div
            class="flex flex-col gap-2.75 border-b border-rule px-4 py-3 sm:sheet-grid sm:px-5
                {flagged(player.uid) ? 'injured-mark' : ''}
                {draft.mvp === player.uid ? 'bg-accent/5' : ''}"
        >
            <div class="min-w-0">
                <p class="truncate text-label font-semibold text-ink">
                    <span class="stat-figure text-ink-faint">#{player.number}</span>
                    {player.name}
                </p>
                <p class="mt-0.5 truncate text-note text-ink-faint">
                    {player.position}{draft.mvp === player.uid ? ' · ★ MVP' : ''}
                </p>
            </div>

            <div class="grid grid-cols-5 gap-1.5 sm:contents">
                {#each TALLY_KEYS as key (key)}
                    {@const count = draft.players[player.uid]?.[key] ?? 0}
                    <div
                        class="flex flex-col items-center gap-1 rounded-tile border border-hairline
                            bg-white/2 py-1.75 sm:block sm:border-0 sm:bg-transparent sm:py-0
                            sm:text-center"
                    >
                        <span class="kicker sm:hidden">{i18n.t(COLUMN_LABELS[key])}</span>
                        <span
                            class="stat-figure text-body font-semibold
                                {count === 0
                                    ? 'text-ink-faint/60'
                                    : key === 'touchdowns' ? 'text-accent' : 'text-ink'}"
                        >{count}</span>
                    </div>
                {/each}
            </div>

            <div class="flex flex-wrap gap-2.5 sm:contents">
                <label class="flex min-w-33 flex-1 flex-col gap-1.25 sm:block">
                    <span class="kicker sm:hidden">{i18n.t('tCasualty')}</span>
                    <select
                        value={draft.players[player.uid]?.casualty ?? ''}
                        onchange={event => setCasualty(player.uid, event.currentTarget.value)}
                        {disabled}
                        class={selectClass}
                    >
                        <option value="">{i18n.t('tCasualtyNone')}</option>
                        {#each casualties as outcome (outcome)}
                            <option value={outcome}>{i18n.t(CASUALTY_LABELS[outcome])}</option>
                        {/each}
                    </select>
                </label>

                <label class="flex min-w-25 flex-1 flex-col gap-1.25 sm:block">
                    <span class="kicker sm:hidden">{i18n.t('tLastingInjury')}</span>
                    <select
                        value={draft.players[player.uid]?.injury ?? ''}
                        onchange={event => setInjury(player.uid, event.currentTarget.value)}
                        disabled={disabled
                            || draft.players[player.uid]?.casualty !== 'lasting_injury'}
                        class={selectClass}
                    >
                        <option value="">—</option>
                        {#each characteristics as characteristic (characteristic)}
                            <option value={characteristic}>{characteristic.toUpperCase()}</option>
                        {/each}
                    </select>
                </label>
            </div>
        </div>
    {:else}
        <p class="px-4 py-4 text-note text-ink-faint sm:px-5">{i18n.t('tNoLineup')}</p>
    {/each}
</Card>

<Card title={i18n.t('tMatchDayAwards')} padded={false}>
    <div class="flex flex-col gap-3.5 px-4 py-3.5 sm:flex-row sm:flex-wrap sm:items-end sm:px-5">
        <Field
            label={i18n.t('tAttendance')}
            type="number"
            min="0"
            bind:value={draft.attendance}
            {disabled}
            class="sm:w-28"
        />

        <div class="flex flex-col gap-1.75">
            <span class="kicker text-ink-muted">
                {i18n.t('tFansRoll')} · {i18n.t('tFansCurrent', { count: team.dedicatedFans })}
            </span>
            <div class="grid grid-cols-6 gap-1.5 sm:flex">
                {#each DICE as die (die)}
                    <button
                        type="button"
                        aria-pressed={draft.fansRoll === die}
                        {disabled}
                        onclick={() => (draft.fansRoll = draft.fansRoll === die ? null : die)}
                        class="stat-figure h-10 rounded-field border text-body font-semibold
                            transition-colors sm:size-8 sm:h-8
                            {draft.fansRoll === die
                                ? 'border-accent-edge bg-accent-soft text-ink'
                                : 'border-hairline-strong bg-white/3 text-ink-muted'}"
                    >{die}</button>
                {/each}
            </div>
        </div>

        <label class="flex min-w-48 flex-col gap-1.75">
            <span class="kicker text-ink-muted">{i18n.t('tMvpOne')}</span>
            <select bind:value={draft.mvp} {disabled} class={selectClass}>
                <option value="">{i18n.t('tMvpNone')}</option>
                {#each team.players as player (player.uid)}
                    <option value={player.uid}>#{player.number} {player.name}</option>
                {/each}
            </select>
        </label>

        <button
            type="button"
            aria-pressed={draft.noStalling}
            {disabled}
            onclick={() => (draft.noStalling = !draft.noStalling)}
            class="flex items-center gap-2.25 rounded-field border px-3.25 py-2.5 text-body
                font-semibold transition-colors
                {draft.noStalling
                    ? 'border-accent-edge bg-accent/10 text-ink'
                    : 'border-hairline-strong text-ink-muted'}"
        >
            <span
                class="flex size-4 flex-none items-center justify-center rounded-chip border
                    stat-figure text-kicker text-app
                    {draft.noStalling ? 'border-accent bg-accent' : 'border-hairline-strong'}"
            >{draft.noStalling ? '✓' : ''}</span>
            {i18n.t('tNoStalling')}
        </button>
    </div>
</Card>
