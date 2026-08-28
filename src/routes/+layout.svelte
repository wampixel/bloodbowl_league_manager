<script lang="ts">
    import { page } from '$app/state';
    import { afterNavigate } from '$app/navigation';

    import { resolve } from '$app/paths';

    import './layout.css';
    import { setI18n } from '$lib/i18n/context';
    import { LOCALES } from '$lib/i18n';
    import Banner from '$lib/components/ui/banner.svelte';
    import LeagueNav from '$lib/components/leagueNav.svelte';

    import type { Snippet } from 'svelte';
    import type { LeagueSummary } from '$lib/types/league';
    import type { LayoutServerData } from './$types';

    interface Props {
        data: LayoutServerData
        children: Snippet
    }

    let { data, children }: Props = $props();

    const i18n = setI18n(() => data.locale);

    let leagueMenuOpen = $state(false);
    let userMenuOpen = $state(false);

    afterNavigate(() => {
        leagueMenuOpen = false;
        userMenuOpen = false;
    });

    let league = $derived(data.currentLeague);
    let authenticated = $derived(Boolean(data.user));
    let role = $derived(league?.role ?? 'visitor');
    let isCommissioner = $derived(role === 'commissioner');
    let isMember = $derived(role !== 'visitor');

</script>

{#snippet leagueOption(entry: LeagueSummary)}
    <a
        role="option"
        aria-selected={entry.uid === league?.uid}
        href={resolve('/leagues/[league]/standings', { league: entry.uid })}
        class="flex items-center gap-2.5 border-b border-rule px-3 py-2.5 transition-colors
            hover:bg-white/5 {entry.uid === league?.uid ? 'bg-accent-soft' : ''}"
    >
        <span
            class="stat-figure flex size-5.5 flex-none items-center
                justify-center rounded-chip bg-white/6 text-caret text-ink-muted"
        >S{entry.seasonNumber}</span>
        <span class="min-w-0">
            <span
                class="block text-label font-semibold
                    {entry.uid === league?.uid ? 'text-accent' : 'text-ink'}"
            >{entry.name}</span>
            <span class="mt-0.5 block text-micro text-ink-muted">
                {entry.teamCount} · {i18n.t('tRound', { n: entry.round, total: entry.rounds })}
            </span>
        </span>
    </a>
{/snippet}

<div class="flex min-h-screen flex-col bg-app">
    <header class="sticky top-0 z-30 border-b border-hairline bg-nav">
        <div class="nav-rail h-0.75"></div>

        <div class="mx-auto flex h-14.5 max-w-350 items-center gap-6 px-4 sm:px-6">
            <div class="relative flex-none">
                <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={leagueMenuOpen}
                    onclick={() => (leagueMenuOpen = !leagueMenuOpen)}
                    class="flex items-center gap-2.5 rounded-field px-2 py-1.5 transition-colors hover:bg-white/5"
                >
                    <span
                        class="flex size-6.5 items-center justify-center rounded-badge
                            bg-linear-160 from-accent to-accent-deep text-panel font-extrabold text-cream"
                    >{(league?.name ?? 'B').charAt(0).toUpperCase()}</span>
                    <span class="hidden text-lede font-semibold tracking-tight text-ink sm:inline">
                        {league?.name ?? 'Blood Bowl'}
                    </span>
                    {#if league}
                        <span
                            class="stat-figure rounded-sm border border-hairline-strong px-1.5 py-0.5
                                text-caret text-ink-faint"
                        >S{league.seasonNumber}</span>
                    {/if}
                    <span class="stat-figure text-caret text-ink-muted">{leagueMenuOpen ? '▴' : '▾'}</span>
                </button>

                {#if leagueMenuOpen}
                    <button
                        type="button"
                        tabindex="-1"
                        aria-label={i18n.t('tClose')}
                        class="fixed inset-0 z-40 cursor-default"
                        onclick={() => (leagueMenuOpen = false)}
                    ></button>
                    <div
                        role="listbox"
                        class="absolute top-[calc(100%+0.5rem)] left-0 z-50 min-w-66.5 overflow-hidden
                            rounded-menu border border-hairline-strong bg-menu shadow-menu"
                    >
                        {#each data.leagues as entry (entry.uid)}
                            {@render leagueOption(entry)}
                        {/each}

                        {#if data.publicLeagues.length}
                            <p
                                class="kicker border-b border-rule bg-white/2 px-3 py-2 text-ink-faint"
                            >{i18n.t('tPublicLeagues')}</p>
                            {#each data.publicLeagues as entry (entry.uid)}
                                {@render leagueOption(entry)}
                            {/each}
                        {:else if !data.leagues.length}
                            <p class="px-3 py-3 text-note text-ink-muted">{i18n.t('tNoLeagues')}</p>
                        {/if}
                        {#if authenticated}
                            <a
                                href={resolve('/leagues/new')}
                                class="block px-3 py-2.5 text-help font-semibold text-ink-muted
                                    transition-colors hover:text-accent"
                            >+ {i18n.t('createLeague')}</a>
                        {/if}
                    </div>
                {/if}
            </div>

            <nav class="hidden h-full items-center gap-1 md:flex">
                {#if league}
                    <LeagueNav league={league.uid} {isMember} />
                {/if}
            </nav>

            <div class="ml-auto flex items-center gap-3">
                {#if league}
                    <span class="hidden text-help text-ink-muted lg:inline">
                        {i18n.t('tRound', { n: league.round, total: league.rounds })}
                    </span>
                {/if}

                <form method="POST" action="/locale" class="flex items-center gap-0.5">
                    <input type="hidden" name="redirectTo" value={page.url.pathname} />
                    {#each LOCALES as code (code)}
                        <button
                            name="locale"
                            value={code}
                            class="stat-figure rounded-chip px-1.5 py-1 text-kicker uppercase transition-colors
                                {data.locale === code ? 'bg-white/8 text-ink' : 'text-ink-faint hover:text-ink'}"
                        >{code}</button>
                    {/each}
                </form>

                {#if isCommissioner && league}
                    <a
                        href={resolve('/leagues/[league]/admin', { league: league.uid })}
                        title={i18n.t('tLeagueAdmin')}
                        class="kicker flex items-center gap-1.5 rounded-chip bg-accent-soft
                            px-1.75 py-1 text-accent transition-colors hover:bg-accent-soft/70"
                    >
                        <span>{i18n.t('tCommissioner')}</span>
                        {#if data.pendingApprovals > 0}
                            <span
                                class="stat-figure flex min-w-3.75 items-center justify-center
                                    rounded-pill bg-warn px-1 text-pip font-bold text-app"
                                aria-label={i18n.t('tPendingCount', { count: data.pendingApprovals })}
                            >{data.pendingApprovals}</span>
                        {/if}
                    </a>
                {/if}

                {#if authenticated}
                    <div class="relative">
                        <button
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={userMenuOpen}
                            aria-label={i18n.t('tCoachMenu')}
                            onclick={() => (userMenuOpen = !userMenuOpen)}
                            class="flex size-7 items-center justify-center rounded-pill border border-hairline-strong
                                bg-chip text-note font-semibold text-ink/70 transition-colors
                                hover:border-accent-edge"
                        >{(data.user?.username ?? '?').charAt(0).toUpperCase()}</button>

                        {#if userMenuOpen}
                            <button
                                type="button"
                                tabindex="-1"
                                aria-label={i18n.t('tClose')}
                                class="fixed inset-0 z-40 cursor-default"
                                onclick={() => (userMenuOpen = false)}
                            ></button>
                            <div
                                role="menu"
                                class="absolute top-[calc(100%+0.5rem)] right-0 z-50 min-w-67 overflow-hidden
                                    rounded-menu border border-hairline-strong bg-menu shadow-menu"
                            >
                                <div class="border-b border-hairline px-3.5 py-3">
                                    <p class="text-label font-semibold text-ink">{data.user?.username}</p>
                                    <p class="mt-0.5 truncate text-micro text-ink-muted">
                                        {data.user?.email} · {i18n.t(
                                            role === 'commissioner' ? 'tCommissioner' : 'tCoach',
                                        )}
                                    </p>
                                </div>
                                <a
                                    role="menuitem"
                                    href={resolve('/me/teams')}
                                    class="block border-b border-rule px-3.5 py-2.5 transition-colors
                                        hover:bg-white/5"
                                >
                                    <span class="block text-label font-semibold text-ink">
                                        {i18n.t('myTeams')}
                                    </span>
                                    <span class="mt-0.5 block text-micro text-ink-muted">
                                        {i18n.t('tMyTeamsSub')}
                                    </span>
                                </a>
                                <a
                                    role="menuitem"
                                    href={resolve('/me/friendlies/new')}
                                    class="block border-b border-rule px-3.5 py-2.5 transition-colors
                                        hover:bg-white/5"
                                >
                                    <span class="block text-label font-semibold text-ink">
                                        {i18n.t('recordFriendly')}
                                    </span>
                                    <span class="mt-0.5 block text-micro text-ink-muted">
                                        {i18n.t('tFriendlySub')}
                                    </span>
                                </a>
                                <form method="POST" action="/logout">
                                    <button
                                        role="menuitem"
                                        class="w-full px-3.5 py-2.5 text-left text-help font-semibold
                                            text-ink-muted transition-colors hover:text-warn"
                                    >{i18n.t('tSignOut')}</button>
                                </form>
                            </div>
                        {/if}
                    </div>
                {:else}
                    <a
                        href={resolve('/login')}
                        class="rounded-control bg-accent px-3.5 py-2 text-body font-semibold
                            text-cream transition-colors hover:bg-accent-hover"
                    >{i18n.t('signIn')}</a>
                {/if}
            </div>
        </div>
    </header>

    {#if !authenticated && league}
        <Banner tag={i18n.t('publicLeague')}>{i18n.t('readOnly')}</Banner>
    {/if}

    <main class="mx-auto w-full max-w-350 flex-1 px-4 pt-6 pb-16 sm:px-6 md:pt-8 md:pb-13">
        {@render children()}
    </main>

    {#if league}
        <nav class="tab-bar sticky bottom-0 z-30 flex border-t border-hairline md:hidden">
            <LeagueNav league={league.uid} {isMember} variant="bottom" />
        </nav>
    {/if}
</div>
