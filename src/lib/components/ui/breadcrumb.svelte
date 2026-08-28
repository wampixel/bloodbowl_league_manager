<script module lang="ts">
    export const crumbClass = 'text-help font-semibold text-ink-muted transition-colors '
        + 'hover:text-accent';
</script>

<script lang="ts">
    import { useI18n } from '$lib/i18n/context';

    import type { Snippet } from 'svelte';

    interface Props {
        current: string
        children: Snippet
    }

    let { current, children }: Props = $props();

    const i18n = useI18n();
</script>

<nav aria-label={i18n.t('breadcrumb')} class="flex flex-wrap items-center gap-2">
    {@render children()}
    <span class="stat-figure text-note text-ink/25">/</span>
    <span class="text-help font-semibold text-ink/75">{current}</span>
</nav>
