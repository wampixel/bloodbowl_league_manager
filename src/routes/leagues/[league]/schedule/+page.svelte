<script lang="ts">
    import { useI18n } from '$lib/i18n/context';
    import Card from '$lib/components/ui/card.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';

    const i18n = useI18n();
</script>

<div class="flex flex-col gap-6">
    <PageTitle title={i18n.t('schedule')} kicker={i18n.t('tFixturesBracket')} />
    <Card padded={false} banner>
        <EmptyState title={i18n.t('tNoFixtures')} />
    </Card>
</div>
