<script module lang="ts">
    export const crumbClass = 'text-help font-semibold text-ink-muted transition-colors '
      + 'hover:text-accent';
</script>

<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        current: string
        children: Snippet
    }

    let { current, children }: Props = $props();
</script>

<nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2">
    {@render children()}
    <span class="stat-figure text-note text-ink/25">/</span>
    <span class="text-help font-semibold text-ink/75">{current}</span>
</nav>
