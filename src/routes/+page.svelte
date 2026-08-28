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
    <EmptyState
        title={i18n.t('tNoPublicLeagues')}
        description={i18n.t(data.authenticated ? 'tNoPublicLeaguesOwnSub' : 'tNoPublicLeaguesSub')}
    >
        {#snippet actions()}
            {#if data.authenticated}
                <a href={resolve('/leagues/new')} class={buttonClass()}>
                    {i18n.t('createLeague')}
                </a>
            {:else}
                <a href={resolve('/login')} class={buttonClass()}>{i18n.t('signIn')}</a>
                <a href={resolve('/register')} class={buttonClass('secondary')}>
                    {i18n.t('tCreateAccount')}
                </a>
            {/if}
        {/snippet}
    </EmptyState>
</Card>
