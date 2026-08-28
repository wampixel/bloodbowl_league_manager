<script lang="ts">
    interface Column {
        label: string
        align?: 'left' | 'center' | 'right'
    }

    interface Props {
        columns: Column[]
        py?: string
        class?: string
    }

    let { columns, py = 'py-2.5', class: klass = '' }: Props = $props();

    const ALIGN: Record<'left' | 'center' | 'right', string> = {
        left: '',
        center: 'text-center',
        right: 'text-right',
    };
</script>

<div class="gap-2.5 border-b border-hairline px-4 sm:px-5 {py} {klass}">
    {#each columns as column, index (index)}
        <div class="kicker {ALIGN[column.align ?? 'left']}">{column.label}</div>
    {/each}
</div>
