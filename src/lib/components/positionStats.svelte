<script lang="ts">
    interface Props {
        move: number
        strength: number
        agility: number
        passing: number
        armour: number
    }

    let { move, strength, agility, passing, armour }: Props = $props();

    const CELL = 'stat-figure text-center text-label font-semibold';
</script>

<div class={CELL}>{move}</div>
<div class={CELL}>{strength}</div>
<div class={CELL}>{agility}+</div>
<div class={CELL}>{passing}+</div>
<div class={CELL}>{armour}+</div>
