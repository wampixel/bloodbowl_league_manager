<script lang="ts">
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Card from '$lib/components/ui/card.svelte';
    import EmptyState from '$lib/components/ui/emptyState.svelte';
    import { buttonClass } from '$lib/components/ui/buttonStyles';

    import type { PageData } from './$types';

    interface Props {
        data: PageData
    }

    let { data }: Props = $props();

    const i18n = useI18n();
</script>

<Card padded={false} banner>
    <EmptyState title={i18n.t('tInviteRefused')} description={i18n.t(data.message)}>
        {#snippet actions()}
            <a href={resolve('/')} class={buttonClass()}>{i18n.t('tBackHome')}</a>
        {/snippet}
    </EmptyState>
</Card>
