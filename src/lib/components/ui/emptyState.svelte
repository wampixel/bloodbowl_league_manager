<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        title: string
        description?: string
        class?: string
        actions?: Snippet
    }

    let { title, description, class: klass = '', actions }: Props = $props();
</script>

<div class="flex flex-col items-center gap-3 px-5 py-12 text-center {klass}">
    <p class="text-panel font-semibold text-ink">{title}</p>
    {#if description}
        <p class="max-w-[42ch] text-body leading-normal text-ink-muted">{description}</p>
    {/if}
    {#if actions}
        <div class="mt-1 flex flex-wrap items-center justify-center gap-2">{@render actions()}</div>
    {/if}
</div>
