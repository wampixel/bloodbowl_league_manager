<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        py?: string
        class?: string
        children: Snippet
    }

    let { py = 'py-3', class: klass = '', children }: Props = $props();
</script>

<div class="border-b border-rule px-4 sm:px-5 {py} {klass}">
    {@render children()}
</div>
