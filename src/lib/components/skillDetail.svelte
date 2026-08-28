<script lang="ts">
    import { useI18n } from '$lib/i18n/context';

    interface Skill {
        code: string
        label: string
        description: string | null
    }

    interface Props {
        skills: Skill[]
        prefix: string
        open: string | null
        dense?: boolean
    }

    let { skills, prefix, open, dense = false }: Props = $props();

    const i18n = useI18n();

    let shown = $derived(skills.filter(skill => open === `${prefix}:${skill.code}`));
</script>

{#each shown as skill (skill.code)}
    <div
        class="rounded-r-tile border-l-2 border-accent bg-white/3
            {dense ? 'mt-2 px-2.75 py-2.25' : 'mt-2.25 px-3 py-2.5'}"
    >
        <p class="{dense ? 'text-micro' : 'text-note'} font-semibold text-ink">{skill.label}</p>
        <p class="{dense ? 'mt-0.75' : 'mt-1'} text-note leading-relaxed text-ink-muted">
            {skill.description ?? i18n.t('tNoDescription')}
        </p>
    </div>
{/each}
