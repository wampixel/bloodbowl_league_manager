<script lang="ts">
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Breadcrumb, { crumbClass } from '$lib/components/ui/breadcrumb.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import Disclosure from '$lib/components/ui/disclosure.svelte';
    import ListRow from '$lib/components/ui/listRow.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import TableHead from '$lib/components/ui/tableHead.svelte';
    import PositionStats from '$lib/components/positionStats.svelte';
    import SkillChips from '$lib/components/skillChips.svelte';
    import SkillDetail from '$lib/components/skillDetail.svelte';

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

    let columns = $derived([
        { label: i18n.t('tColPos') },
        { label: 'MA', align: 'center' as const },
        { label: 'ST', align: 'center' as const },
        { label: 'AG', align: 'center' as const },
        { label: 'PA', align: 'center' as const },
        { label: 'AV', align: 'center' as const },
        { label: i18n.t('tCost'), align: 'right' as const },
    ]);

    const access = (position: { primary: string | null, secondary: string | null }): string => {
        const parts: string[] = [];
        if (position.primary) parts.push(`${i18n.t('tPrimary')} ${position.primary.replace(/,/g, ', ')}`);
        if (position.secondary) parts.push(`${i18n.t('tSecondary')} ${position.secondary.replace(/,/g, ', ')}`);
        return parts.join(' · ');
    };
</script>

<div class="flex flex-col gap-5">
    <Breadcrumb current={roster.label}>
        <a href={resolve('/me/teams')} class={crumbClass}>‹ {i18n.t('myTeams')}</a>
    </Breadcrumb>

    <PageTitle
        title={roster.label}
        kicker={i18n.t('tGenericRoster')}
        kickerTone="accent"
        subtitle={i18n.t('tGenericSub')}
    />

    <Card padded={false}>
        <TableHead {columns} py="py-3" class="roster-reference-grid" />

        {#each roster.positions as position (position.uid)}
            <ListRow py="py-3.25">
                <div class="roster-reference-grid items-center gap-2.5">
                    <div class="min-w-0">
                        <p class="text-label text-ink">{position.label}</p>
                        <p class="stat-figure mt-0.75 text-micro text-ink-faint">
                            {i18n.t('tMaxOfPosition', { max: position.max })}
                        </p>
                    </div>
                    <PositionStats
                        move={position.move}
                        strength={position.strength}
                        agility={position.agility}
                        passing={position.passing}
                        armour={position.armour}
                    />
                    <div class="stat-figure text-right text-label font-semibold text-ink/80">
                        {i18n.formatGold(position.cost)}
                    </div>
                </div>

                {#if position.skills.length}
                    <div class="mt-2.25 flex flex-wrap gap-1.5">
                        <SkillChips
                            skills={position.skills}
                            prefix={position.uid}
                            bind:open={openSkill}
                        />
                    </div>
                {/if}

                <SkillDetail skills={position.skills} prefix={position.uid} open={openSkill} />

                {#if access(position)}
                    <p class="mt-2 text-micro text-ink-faint">
                        {i18n.t('tSkillAccess')} · {access(position)}
                    </p>
                {/if}
            </ListRow>
        {/each}
    </Card>

    <Card title={i18n.t('tTeamRules')} padded={false}>
        {#each rules as rule (rule.key)}
            <div class="border-b border-rule last:border-b-0">
                <Disclosure
                    open={openRule === rule.key}
                    onToggle={() => (openRule = openRule === rule.key ? null : rule.key)}
                    py="py-3.5"
                    class=""
                >
                    <span class="text-label font-semibold text-ink">{rule.title}</span>

                    {#snippet panel()}
                        <p class="px-4 pb-3.5 text-note leading-relaxed text-ink-muted sm:px-5">
                            {rule.body}
                        </p>
                    {/snippet}
                </Disclosure>
            </div>
        {/each}
    </Card>
</div>
