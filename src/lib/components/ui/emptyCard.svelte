<script lang="ts">
    import Card from './card.svelte';
    import EmptyState from './emptyState.svelte';

    import type { Snippet } from 'svelte';

    interface Props {
        title: string
        description?: string
        actions?: Snippet
    }

    let { title, description, actions }: Props = $props();
</script>

<Card padded={false} banner>
    <EmptyState {title} {description} {actions} />
</Card>
