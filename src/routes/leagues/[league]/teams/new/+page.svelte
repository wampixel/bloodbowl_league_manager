<script lang="ts">
    import { untrack } from 'svelte';

    import { enhance } from '$app/forms';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import Field from '$lib/components/ui/field.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';

    import type { PositionOption } from '$lib/types/league';
    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    type StaffKey = 'rerolls' | 'apothecary' | 'cheerleaders' | 'assistantCoaches' | 'dedicatedFans';

    const emptyStaff = (): Record<StaffKey, number> => ({
        rerolls: 0,
        apothecary: 0,
        cheerleaders: 0,
        assistantCoaches: 0,
        dedicatedFans: data.limits.dedicatedFansMin,
    });

    let roster = $state(untrack(() => form?.values.roster ?? ''));
    let quantities = $state<Record<string, number>>({});
    let staff = $state(emptyStaff());
    let rail = $state<HTMLDivElement | null>(null);
    let openSkill = $state<string | null>(null);

    let selected = $derived(data.rosters.find(option => option.uid === roster) ?? null);
    let positions = $derived(selected?.positions ?? []);
    let rerollCost = $derived(selected?.rerollCost ?? 0);
    let apothecaryAllowed = $derived(selected?.apothecary ?? false);

    let count = $derived(positions.reduce(
        (total, position) => total + (quantities[position.uid] ?? 0),
        0,
    ));

    let squadTotal = $derived(positions.reduce(
        (total, position) => total + position.cost * (quantities[position.uid] ?? 0),
        0,
    ));

    let staffTotal = $derived(
        staff.rerolls * rerollCost
        + staff.apothecary * data.costs.apothecary
        + staff.assistantCoaches * data.costs.assistantCoach
        + staff.cheerleaders * data.costs.cheerleader
        + Math.max(0, staff.dedicatedFans - data.limits.dedicatedFansMin) * data.costs.dedicatedFan,
    );

    let spent = $derived(squadTotal + staffTotal);
    let left = $derived(data.budget - spent);
    let overBudget = $derived(spent > data.budget);

    let canSubmit = $derived(
        Boolean(selected)
        && !overBudget
        && count >= data.minPlayers
        && count <= data.maxPlayers,
    );
    let canDraft = $derived(Boolean(selected) && !overBudget && count <= data.maxPlayers);

    let hint = $derived.by(() => {
        if (!selected) return { warn: false, text: i18n.t('tPickRoster') };
        if (overBudget) return { warn: true, text: i18n.t('tSquadOverBudget') };
        if (count > data.maxPlayers) return { warn: true, text: i18n.t('tSquadAboveSixteen') };
        if (count < data.minPlayers) return { warn: true, text: i18n.t('tSquadBelowEleven') };
        return { warn: false, text: i18n.t('tSquadLegal') };
    });

    const pickRoster = (uid: string) => {
        roster = uid;
        quantities = {};
        staff = emptyStaff();
        openSkill = null;
    };

    const scrollRail = (direction: number) => {
        rail?.scrollBy({ left: direction * rail.clientWidth * 0.8, behavior: 'smooth' });
    };

    const step = (uid: string, delta: number, max: number) => {
        const next = (quantities[uid] ?? 0) + delta;
        if (next < 0 || next > max) return;
        quantities = { ...quantities, [uid]: next };
    };

    const stepStaff = (key: StaffKey, delta: number, min: number, max: number) => {
        const next = staff[key] + delta;
        if (next < min || next > max) return;
        staff = { ...staff, [key]: next };
    };

    const rosterHint = (rerollPrice: number, apothecary: boolean): string => {
        const reroll = `${i18n.formatGold(rerollPrice)} ${i18n.t('tReroll')}`;
        return apothecary ? `${reroll} · ${i18n.t('tApothecary')}` : reroll;
    };

    const STAT_CELL = 'stat-figure text-center text-label font-semibold';

    const STEP_BUTTON = 'stat-figure flex size-5.5 items-center justify-center rounded-chip '
      + 'border border-hairline-strong text-note text-ink-muted transition-colors '
      + 'hover:border-accent-edge hover:text-ink disabled:opacity-30 '
      + 'disabled:hover:border-hairline-strong';
</script>

{#snippet stepperCell(position: PositionOption, quantity: number)}
    <div class="flex flex-none items-center gap-1.5">
        <button
            type="button"
            aria-label="-1 {position.label}"
            disabled={quantity === 0}
            onclick={() => step(position.uid, -1, position.max)}
            class={STEP_BUTTON}
        >–</button>
        <span class="stat-figure w-4 text-center text-body font-semibold">{quantity}</span>
        <button
            type="button"
            aria-label="+1 {position.label}"
            disabled={quantity >= position.max}
            onclick={() => step(position.uid, 1, position.max)}
            class={STEP_BUTTON}
        >+</button>
    </div>
{/snippet}

{#snippet statTile(label: string, value: string)}
    <div class="rounded-tile bg-white/3 px-1 py-1.75 text-center">
        <p class="kicker text-pip">{label}</p>
        <p class="stat-figure mt-0.75 text-label font-semibold">{value}</p>
    </div>
{/snippet}

{#snippet skillChips(position: PositionOption)}
    {#each position.skills as skill (skill.code)}
        {@const key = `${position.uid}:${skill.code}`}
        <button
            type="button"
            aria-expanded={openSkill === key}
            onclick={() => (openSkill = openSkill === key ? null : key)}
            class="rounded-badge border px-1.75 py-1 text-micro font-semibold transition-colors
                {openSkill === key
                    ? 'border-accent-edge bg-accent-soft text-accent'
                    : 'border-hairline-strong text-ink-muted hover:border-accent-edge hover:text-ink'}"
        >{skill.label}</button>
    {/each}
{/snippet}

{#snippet stepper(key: StaffKey, label: string, note: string, min: number, max: number)}
    <div
        class="flex items-center gap-2.75 rounded-tile border border-hairline-strong
            bg-white/3 px-3 py-2.75"
    >
        <div class="min-w-0 flex-1">
            <p class="truncate text-label text-ink">{label}</p>
            <p class="stat-figure mt-0.75 text-micro text-ink-faint">{note}</p>
        </div>
        <div class="flex items-center gap-1.75">
            <button
                type="button"
                aria-label="-1 {label}"
                disabled={staff[key] <= min}
                onclick={() => stepStaff(key, -1, min, max)}
                class={STEP_BUTTON}
            >–</button>
            <span class="stat-figure w-3 text-center text-body font-semibold">{staff[key]}</span>
            <button
                type="button"
                aria-label="+1 {label}"
                disabled={staff[key] >= max}
                onclick={() => stepStaff(key, 1, min, max)}
                class={STEP_BUTTON}
            >+</button>
        </div>
    </div>
{/snippet}

<form method="POST" use:enhance class="mx-auto flex w-full max-w-225 flex-col gap-5">
    <PageTitle
        title={i18n.t('tCreateTeam')}
        kicker={i18n.t('tCreateTeamStep', { league: data.leagueName })}
        kickerTone="accent"
    />

    {#if form?.message}
        <p
            class="rounded-control border border-accent-edge bg-accent-soft px-3 py-2
                text-body text-accent"
            role="alert"
        >{form.message}</p>
    {/if}

    <Card>
        <div class="flex flex-col gap-4">
            <div class="grid grid-cols-[repeat(auto-fit,minmax(13.75rem,1fr))] gap-4">
                <Field
                    label={i18n.t('tTeamName')}
                    name="name"
                    required
                    minlength={3}
                    maxlength={120}
                    value={form?.values.name ?? ''}
                    placeholder="Ashfall Ironclads"
                />
                <Field
                    label={i18n.t('tCoachName')}
                    name="coachName"
                    required
                    minlength={2}
                    maxlength={60}
                    value={form?.values.coachName ?? data.coachName}
                    placeholder="Kessa Vorn"
                />
            </div>

            <div>
                <div class="mb-2.5 flex items-center gap-2.5">
                    <p class="kicker">{i18n.t('tRosterRace')}</p>
                    <div class="ml-auto flex gap-1.5">
                        <button
                            type="button"
                            aria-label={i18n.t('tPrevRosters')}
                            onclick={() => scrollRail(-1)}
                            class="stat-figure flex size-6.5 items-center justify-center rounded-badge
                                border border-hairline-strong text-body text-ink/70 transition-colors
                                hover:border-accent-edge hover:text-ink"
                        >‹</button>
                        <button
                            type="button"
                            aria-label={i18n.t('tNextRosters')}
                            onclick={() => scrollRail(1)}
                            class="stat-figure flex size-6.5 items-center justify-center rounded-badge
                                border border-hairline-strong text-body text-ink/70 transition-colors
                                hover:border-accent-edge hover:text-ink"
                        >›</button>
                    </div>
                </div>

                <input type="hidden" name="roster" value={roster} />

                <div
                    bind:this={rail}
                    role="radiogroup"
                    aria-label={i18n.t('tRosterRace')}
                    class="no-scrollbar grid snap-x snap-mandatory grid-flow-col grid-rows-2
                        auto-cols-[calc((100%-0.5625rem)/2)] gap-2.25 overflow-x-auto scroll-smooth
                        pb-0.5 sm:auto-cols-[calc((100%-2.25rem)/5)]"
                >
                    {#each data.rosters as option (option.uid)}
                        <button
                            type="button"
                            role="radio"
                            aria-checked={roster === option.uid}
                            onclick={() => pickRoster(option.uid)}
                            class="snap-start rounded-tile border px-3.25 py-3 text-left transition-colors
                                {roster === option.uid
                                    ? 'border-accent-edge bg-accent-soft'
                                    : 'border-hairline-strong bg-white/2 hover:border-accent-edge'}"
                        >
                            <span class="block text-label font-semibold text-ink">{option.label}</span>
                            <span class="mt-0.75 block text-micro text-ink-faint">
                                {rosterHint(option.rerollCost, option.apothecary)}
                            </span>
                        </button>
                    {/each}
                </div>
            </div>
        </div>
    </Card>

    <Card title={i18n.t('tStartingRoster')} padded={false}>
        {#snippet actions()}
            <span class="stat-figure text-micro text-ink-muted">
                {i18n.t('tBudget')} {i18n.formatGold(data.budget)}
            </span>
            <span
                class="stat-figure text-body font-semibold
                    {overBudget ? 'text-warn' : 'text-accent'}"
            >{i18n.t('tSpent')} {i18n.formatGold(spent)}</span>
            <span class="stat-figure text-micro text-ink-muted">
                {i18n.t('tRemaining')} {i18n.formatGold(left)}
            </span>
        {/snippet}

        {#if positions.length}
            <div
                class="starter-grid hidden gap-2.5 border-b border-hairline bg-white/1.5
                    px-4 py-2.5 lg:grid sm:px-5"
            >
                <div class="kicker">{i18n.t('tQuantity')}</div>
                <div class="kicker">{i18n.t('tColPos')}</div>
                <div class="kicker text-center">MA</div>
                <div class="kicker text-center">ST</div>
                <div class="kicker text-center">AG</div>
                <div class="kicker text-center">PA</div>
                <div class="kicker text-center">AV</div>
                <div class="kicker">{i18n.t('tSkills')}</div>
                <div class="kicker text-right">{i18n.t('tCost')}</div>
                <div class="kicker text-right">{i18n.t('tTotal')}</div>
            </div>
        {/if}

        {#each positions as position (position.uid)}
            {@const quantity = quantities[position.uid] ?? 0}
            <div class="border-b border-rule px-4 py-3 sm:px-5">
                <div class="starter-grid hidden items-center gap-2.5 lg:grid">
                    {@render stepperCell(position, quantity)}

                    <div class="min-w-0">
                        <span class="block truncate text-label text-ink">{position.label}</span>
                        <span class="stat-figure text-caret text-ink-faint">
                            {i18n.t('tMaxOf', { n: position.max })}
                        </span>
                    </div>

                    <div class={STAT_CELL}>{position.move}</div>
                    <div class={STAT_CELL}>{position.strength}</div>
                    <div class={STAT_CELL}>{position.agility}+</div>
                    <div class={STAT_CELL}>{position.passing}+</div>
                    <div class={STAT_CELL}>{position.armour}+</div>

                    <div class="flex min-w-0 flex-wrap gap-1">
                        {@render skillChips(position)}
                    </div>

                    <span class="stat-figure text-right text-note text-ink-muted">
                        {i18n.formatGold(position.cost)}
                    </span>
                    <span class="stat-figure text-right text-body font-semibold">
                        {i18n.formatGold(position.cost * quantity)}
                    </span>
                </div>

                <div class="flex flex-col gap-2.5 lg:hidden">
                    <div class="flex items-center gap-2.5">
                        {@render stepperCell(position, quantity)}
                        <div class="min-w-0 flex-1">
                            <span class="block truncate text-label text-ink">{position.label}</span>
                            <span class="stat-figure mt-0.75 block text-micro text-ink-faint">
                                {i18n.formatGold(position.cost)} · {i18n.t('tMaxOf', { n: position.max })}
                            </span>
                        </div>
                        <span class="stat-figure flex-none text-label font-semibold">
                            {i18n.formatGold(position.cost * quantity)}
                        </span>
                    </div>

                    <div class="grid grid-cols-5 gap-1.5">
                        {@render statTile('MA', String(position.move))}
                        {@render statTile('ST', String(position.strength))}
                        {@render statTile('AG', `${position.agility}+`)}
                        {@render statTile('PA', `${position.passing}+`)}
                        {@render statTile('AV', `${position.armour}+`)}
                    </div>

                    <div class="flex flex-wrap gap-1">
                        {@render skillChips(position)}
                    </div>
                </div>

                {#each position.skills.filter(skill => openSkill === `${position.uid}:${skill.code}`) as skill (skill.code)}
                    <div class="mt-2 rounded-r-tile border-l-2 border-accent bg-white/3 px-2.75 py-2.25">
                        <p class="text-micro font-semibold text-ink">{skill.label}</p>
                        <p class="mt-0.75 text-note leading-relaxed text-ink-muted">
                            {skill.description ?? i18n.t('tNoDescription')}
                        </p>
                    </div>
                {/each}

                {#if quantity > 0}
                    <input type="hidden" name="position" value="{position.uid}:{quantity}" />
                {/if}
            </div>
        {/each}

        {#if selected}
            <div class="border-t border-b border-rule px-4 py-4 sm:px-5">
                <div class="mb-3 flex flex-wrap items-baseline gap-2.5">
                    <h3 class="text-panel font-semibold text-ink">{i18n.t('tRerollsStaff')}</h3>
                    <p class="text-note text-ink-faint">{i18n.t('tRerollsStaffSub')}</p>
                </div>

                <div class="grid grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] gap-2.25">
                    {@render stepper(
                        'rerolls',
                        i18n.t('tTeamReroll'),
                        `${i18n.formatGold(rerollCost)} · ${i18n.t('tMaxOf', { n: data.limits.rerolls })}`,
                        0,
                        data.limits.rerolls,
                    )}
                    {@render stepper(
                        'apothecary',
                        i18n.t('tApothecary'),
                        apothecaryAllowed
                            ? `${i18n.formatGold(data.costs.apothecary)} · ${i18n.t('tMaxOf', { n: 1 })}`
                            : i18n.t('tApothecaryUnavailable'),
                        0,
                        apothecaryAllowed ? 1 : 0,
                    )}
                    {@render stepper(
                        'cheerleaders',
                        i18n.t('tCheerleaders'),
                        `${i18n.formatGold(data.costs.cheerleader)} · ${i18n.t('tMaxOf', { n: data.limits.cheerleaders })}`,
                        0,
                        data.limits.cheerleaders,
                    )}
                    {@render stepper(
                        'assistantCoaches',
                        i18n.t('tAssistantCoaches'),
                        `${i18n.formatGold(data.costs.assistantCoach)} · ${i18n.t('tMaxOf', { n: data.limits.assistantCoaches })}`,
                        0,
                        data.limits.assistantCoaches,
                    )}
                    {@render stepper(
                        'dedicatedFans',
                        i18n.t('tDedicatedFans'),
                        `${i18n.formatGold(data.costs.dedicatedFan)} · ${data.limits.dedicatedFansMin}–${data.limits.dedicatedFansMax}`,
                        data.limits.dedicatedFansMin,
                        data.limits.dedicatedFansMax,
                    )}
                </div>

                <div class="mt-3.25 flex flex-wrap items-baseline gap-4">
                    <span class="stat-figure text-micro text-ink-muted">
                        {i18n.t('tStaffSubtotal')}
                    </span>
                    <span class="stat-figure text-body font-semibold text-accent">
                        {i18n.formatGold(staffTotal)}
                    </span>
                </div>

                <input type="hidden" name="rerolls" value={staff.rerolls} />
                <input type="hidden" name="cheerleaders" value={staff.cheerleaders} />
                <input type="hidden" name="assistantCoaches" value={staff.assistantCoaches} />
                <input type="hidden" name="dedicatedFans" value={staff.dedicatedFans} />
                {#if staff.apothecary === 1}
                    <input type="hidden" name="apothecary" value="on" />
                {/if}
            </div>
        {/if}

        <div class="flex flex-wrap items-center gap-2.25 px-4 py-4 sm:px-5">
            <Button type="submit" name="intent" value="submit" disabled={!canSubmit}>
                {i18n.t('tSubmitApproval')}
            </Button>
            <Button
                type="submit"
                name="intent"
                value="draft"
                variant="secondary"
                disabled={!canDraft}
            >{i18n.t('tSaveDraft')}</Button>

            <span class="stat-figure ml-auto text-micro {hint.warn ? 'text-warn' : 'text-ink-faint'}">
                {i18n.t('tPlayersCount', { count })} · {hint.text}
            </span>
        </div>
    </Card>
</form>
