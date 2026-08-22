<script lang="ts">
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Card from '$lib/components/ui/card.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';

    import type { PageData } from './$types';

    interface Props {
        data: PageData
    }

    let { data }: Props = $props();

    const i18n = useI18n();

    let roster = $derived(data.roster);
    let openSkill = $state<string | null>(null);
    let openRule = $state<string | null>(null);

    let rules = $derived([
        {
            key: 'reroll',
            title: i18n.t('tRuleReroll'),
            body: i18n.t('tRuleRerollBody', {
                cost: i18n.formatGold(roster.rerollCost),
                after: i18n.formatGold(roster.rerollCostAfter),
            }),
        },
        {
            key: 'apothecary',
            title: i18n.t('tRuleApothecary'),
            body: i18n.t(roster.apothecary ? 'tRuleApothecaryYes' : 'tRuleApothecaryNo'),
        },
        {
            key: 'squad',
            title: i18n.t('tRuleSquad'),
            body: i18n.t('tRuleSquadBody', {
                treasury: i18n.formatGold(roster.startingTreasury),
                min: roster.minPlayers,
                max: roster.maxPlayers,
            }),
        },
    ]);

    const toggleSkill = (key: string) => {
        openSkill = openSkill === key ? null : key;
    };

    const access = (position: { primary: string | null, secondary: string | null }): string => {
        const parts: string[] = [];
        if (position.primary) parts.push(`${i18n.t('tPrimary')} ${position.primary.replace(/,/g, ', ')}`);
        if (position.secondary) parts.push(`${i18n.t('tSecondary')} ${position.secondary.replace(/,/g, ', ')}`);
        return parts.join(' · ');
    };
</script>

<div class="flex flex-col gap-5">
    <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2">
        <a
            href={resolve('/me/teams')}
            class="text-help font-semibold text-ink-muted transition-colors hover:text-accent"
        >‹ {i18n.t('myTeams')}</a>
        <span class="stat-figure text-note text-ink/25">/</span>
        <span class="text-help font-semibold text-ink/75">{roster.label}</span>
    </nav>

    <PageTitle
        title={roster.label}
        kicker={i18n.t('tGenericRoster')}
        kickerTone="accent"
        subtitle={i18n.t('tGenericSub')}
    />

    <Card padded={false}>
        <div
            class="roster-reference-grid gap-2.5 border-b border-hairline px-4 py-3 sm:px-5"
        >
            <div class="kicker">{i18n.t('tColPos')}</div>
            <div class="kicker text-center">MA</div>
            <div class="kicker text-center">ST</div>
            <div class="kicker text-center">AG</div>
            <div class="kicker text-center">PA</div>
            <div class="kicker text-center">AV</div>
            <div class="kicker text-right">{i18n.t('tCost')}</div>
        </div>

        {#each roster.positions as position (position.uid)}
            <div class="border-b border-rule px-4 py-3.25 sm:px-5">
                <div class="roster-reference-grid items-center gap-2.5">
                    <div class="min-w-0">
                        <p class="text-label text-ink">{position.label}</p>
                        <p class="stat-figure mt-0.75 text-micro text-ink-faint">
                            {i18n.t('tMaxOfPosition', { max: position.max })}
                        </p>
                    </div>
                    <div class="stat-figure text-center text-label font-semibold">{position.move}</div>
                    <div class="stat-figure text-center text-label font-semibold">{position.strength}</div>
                    <div class="stat-figure text-center text-label font-semibold">{position.agility}+</div>
                    <div class="stat-figure text-center text-label font-semibold">{position.passing}+</div>
                    <div class="stat-figure text-center text-label font-semibold">{position.armour}+</div>
                    <div class="stat-figure text-right text-label font-semibold text-ink/80">
                        {i18n.formatGold(position.cost)}
                    </div>
                </div>

                {#if position.skills.length}
                    <div class="mt-2.25 flex flex-wrap gap-1.5">
                        {#each position.skills as skill (skill.code)}
                            {@const key = `${position.uid}:${skill.code}`}
                            <button
                                type="button"
                                aria-expanded={openSkill === key}
                                onclick={() => toggleSkill(key)}
                                class="rounded-badge border px-2.25 py-1.25 text-micro font-semibold
                                    transition-colors {openSkill === key
                                        ? 'border-accent-edge bg-accent-soft text-accent'
                                        : 'border-hairline-strong text-ink-muted hover:border-accent-edge hover:text-ink'}"
                            >{skill.label}</button>
                        {/each}
                    </div>
                {/if}

                {#each position.skills.filter(skill => openSkill === `${position.uid}:${skill.code}`) as skill (skill.code)}
                    <div class="mt-2.25 rounded-r-tile border-l-2 border-accent bg-white/3 px-3 py-2.5">
                        <p class="text-note font-semibold text-ink">{skill.label}</p>
                        <p class="mt-1 text-note leading-relaxed text-ink-muted">
                            {skill.description ?? i18n.t('tNoDescription')}
                        </p>
                    </div>
                {/each}

                {#if access(position)}
                    <p class="mt-2 text-micro text-ink-faint">
                        {i18n.t('tSkillAccess')} · {access(position)}
                    </p>
                {/if}
            </div>
        {/each}
    </Card>

    <Card title={i18n.t('tTeamRules')} padded={false}>
        {#each rules as rule (rule.key)}
            <div class="border-b border-rule last:border-b-0">
                <button
                    type="button"
                    aria-expanded={openRule === rule.key}
                    onclick={() => (openRule = openRule === rule.key ? null : rule.key)}
                    class="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors
                        hover:bg-white/2 sm:px-5"
                >
                    <span class="text-label font-semibold text-ink">{rule.title}</span>
                    <span class="stat-figure ml-auto text-note text-ink-muted">
                        {openRule === rule.key ? '▴' : '▾'}
                    </span>
                </button>
                {#if openRule === rule.key}
                    <p class="px-4 pb-3.5 text-note leading-relaxed text-ink-muted sm:px-5">
                        {rule.body}
                    </p>
                {/if}
            </div>
        {/each}
    </Card>
</div>
