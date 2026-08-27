<script lang="ts">
    import { useI18n } from '$lib/i18n/context';
    import Card from '$lib/components/ui/card.svelte';
    import Field from '$lib/components/ui/field.svelte';

    import type { ResultSide } from '$lib/server/db/query/matchResult';
    import type { CasualtyOutcome, Characteristic } from '$lib/server/rules/bb2025';
    import type { TranslationKey } from '$lib/i18n';

    interface Props {
        side: 'home' | 'away'
        team: ResultSide
        casualties: CasualtyOutcome[]
        characteristics: Characteristic[]
        disabled?: boolean
    }

    let { side, team, casualties, characteristics, disabled = false }: Props = $props();

    const i18n = useI18n();

    const CASUALTY_LABELS: Record<CasualtyOutcome, TranslationKey> = {
        badly_hurt: 'tCasualtyBadlyHurt',
        seriously_hurt: 'tCasualtySeriouslyHurt',
        serious_injury: 'tCasualtySeriousInjury',
        lasting_injury: 'tCasualtyLastingInjury',
        dead: 'tCasualtyDead',
    };

    const TALLIES: { suffix: string, key: TranslationKey, of: (player: ResultSide['players'][number]) => number }[] = [
        { suffix: 'td', key: 'tColTouchdowns', of: player => player.touchdowns },
        { suffix: 'comp', key: 'tColCompletions', of: player => player.completions },
        { suffix: 'defl', key: 'tColDeflections', of: player => player.deflections },
        { suffix: 'int', key: 'tColInterceptions', of: player => player.interceptions },
        { suffix: 'cas', key: 'tColCasualties', of: player => player.casualties },
    ];

    const boxClass = 'w-14 rounded-field border border-hairline-strong bg-white/3 px-2 py-1.5'
        + ' text-center stat-figure text-body text-ink outline-none transition-colors'
        + ' focus:border-accent disabled:opacity-40';

    const selectClass = 'rounded-field border border-hairline-strong bg-white/3 px-2 py-1.5'
        + ' text-note text-ink outline-none transition-colors focus:border-accent'
        + ' disabled:opacity-40';
</script>

<Card title={team.teamName} kicker={team.coachName} padded={false}>
    <div class="flex flex-wrap items-end gap-4 border-b border-rule px-4 py-4 sm:px-5">
        <Field
            label={i18n.t('tAttendance')}
            name="{side}:attendance"
            type="number"
            min="0"
            value={team.attendance}
            {disabled}
            class="w-28"
        />
        <Field
            label={i18n.t('tFansRoll')}
            name="{side}:roll"
            type="number"
            min="1"
            max="6"
            value={team.fansRoll ?? ''}
            {disabled}
            class="w-24"
            hint={i18n.t('tFansCurrent', { count: team.dedicatedFans })}
        />
        <label class="flex items-center gap-2 pb-3">
            <input
                type="checkbox"
                name="{side}:stalling"
                checked={team.noStalling}
                {disabled}
                class="size-4 accent-accent"
            />
            <span class="text-note text-ink-muted">{i18n.t('tNoStalling')}</span>
        </label>
    </div>

    {#each team.players as player (player.uid)}
        <div class="flex flex-wrap items-center gap-3 border-b border-rule px-4 py-3 sm:px-5">
            <input type="hidden" name="player" value={player.uid} />

            <div class="min-w-40 flex-1">
                <p class="truncate text-label font-semibold text-ink">
                    <span class="stat-figure text-ink-faint">#{player.number}</span>
                    {player.name}
                </p>
                <p class="mt-0.5 truncate text-note text-ink-faint">{player.position}</p>
            </div>

            {#each TALLIES as tally (tally.suffix)}
                <label class="flex flex-col items-center gap-1">
                    <span class="kicker text-ink-muted">{i18n.t(tally.key)}</span>
                    <input
                        type="number"
                        min="0"
                        name="p:{player.uid}:{tally.suffix}"
                        value={tally.of(player)}
                        {disabled}
                        class={boxClass}
                    />
                </label>
            {/each}

            <label class="flex flex-col items-center gap-1">
                <span class="kicker text-ink-muted">{i18n.t('tMvp')}</span>
                <input
                    type="radio"
                    name="mvp:{side}"
                    value={player.uid}
                    checked={player.mvp}
                    {disabled}
                    class="size-4 accent-accent"
                />
            </label>

            <label class="flex flex-col gap-1">
                <span class="kicker text-ink-muted">{i18n.t('tCasualty')}</span>
                <select name="cas:{player.uid}" {disabled} class={selectClass}>
                    <option value="" selected={player.casualty === null}>
                        {i18n.t('tCasualtyNone')}
                    </option>
                    {#each casualties as outcome (outcome)}
                        <option value={outcome} selected={player.casualty === outcome}>
                            {i18n.t(CASUALTY_LABELS[outcome])}
                        </option>
                    {/each}
                </select>
            </label>

            <label class="flex flex-col gap-1">
                <span class="kicker text-ink-muted">{i18n.t('tLastingInjury')}</span>
                <select name="inj:{player.uid}" {disabled} class={selectClass}>
                    <option value="" selected={player.lastingInjury === null}>—</option>
                    {#each characteristics as characteristic (characteristic)}
                        <option
                            value={characteristic}
                            selected={player.lastingInjury === characteristic}
                        >{characteristic.toUpperCase()}</option>
                    {/each}
                </select>
            </label>
        </div>
    {:else}
        <p class="px-4 py-4 text-note text-ink-faint sm:px-5">{i18n.t('tNoLineup')}</p>
    {/each}
</Card>
