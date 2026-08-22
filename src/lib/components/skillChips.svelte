<script lang="ts">
    interface Skill {
        code: string
        label: string
    }

    interface Props {
        skills: Skill[]
        prefix: string
        open?: string | null
        dense?: boolean
    }

    let { skills, prefix, open = $bindable(null), dense = false }: Props = $props();

    const toggle = (key: string) => {
        open = open === key ? null : key;
    };
</script>

{#each skills as skill (skill.code)}
    {@const key = `${prefix}:${skill.code}`}
    <button
        type="button"
        aria-expanded={open === key}
        onclick={() => toggle(key)}
        class="rounded-badge border text-micro font-semibold transition-colors
            {dense ? 'px-1.75 py-1' : 'px-2.25 py-1.25'} {open === key
                ? 'border-accent-edge bg-accent-soft text-accent'
                : 'border-hairline-strong text-ink-muted hover:border-accent-edge hover:text-ink'}"
    >{skill.label}</button>
{/each}
