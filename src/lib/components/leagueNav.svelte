<script lang="ts">
    import { page } from '$app/state';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';

    interface Props {
        league: string
        isMember: boolean
        variant?: 'top' | 'bottom'
    }

    let { league, isMember, variant = 'top' }: Props = $props();

    const i18n = useI18n();

    const isActive = (href: string) => page.url.pathname.startsWith(href);

    const TOP = 'flex h-full items-center border-b-2 px-3.5 text-label font-semibold transition-colors';
    const BOTTOM = 'flex flex-1 flex-col items-center gap-1.5 py-2 text-micro font-semibold transition-colors';

    const linkClass = (href: string) => {
        if (variant === 'bottom')
            return `${BOTTOM} ${isActive(href) ? 'text-accent' : 'text-ink-muted'}`;
        return `${TOP} ${isActive(href)
            ? 'border-accent text-ink'
            : 'border-transparent text-ink-muted hover:text-ink'}`;
    };
</script>

{#snippet dot(href: string)}
    {#if variant === 'bottom'}
        <span class="h-0.75 w-4.5 rounded-pill {isActive(href) ? 'bg-accent' : 'bg-white/16'}"></span>
    {/if}
{/snippet}

<a
    href={resolve('/leagues/[league]/standings', { league })}
    class={linkClass(`/leagues/${league}/standings`)}
>
    {@render dot(`/leagues/${league}/standings`)}
    {i18n.t('standings')}
</a>

<a
    href={resolve('/leagues/[league]/teams', { league })}
    class={linkClass(`/leagues/${league}/teams`)}
>
    {@render dot(`/leagues/${league}/teams`)}
    {i18n.t('teamsTab')}
</a>

{#if isMember}
    <a
        href={resolve('/leagues/[league]/my-team', { league })}
        class={linkClass(`/leagues/${league}/my-team`)}
    >
        {@render dot(`/leagues/${league}/my-team`)}
        {i18n.t('rosters')}
    </a>
{/if}

<a
    href={resolve('/leagues/[league]/schedule', { league })}
    class={linkClass(`/leagues/${league}/schedule`)}
>
    {@render dot(`/leagues/${league}/schedule`)}
    {i18n.t('schedule')}
</a>
