<script lang="ts">
    import { enhance } from '$app/forms';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import FormMessage from '$lib/components/ui/formMessage.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import StatusBadge from '$lib/components/ui/statusBadge.svelte';
    import MatchResultSide from '$lib/components/matchResultSide.svelte';

    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    let sheet = $derived(data.sheet);
    let played = $derived(sheet.status === 'played');
</script>

<div class="flex flex-col gap-5">
    <FormMessage message={form?.message} />

    <Card padded={false} banner>
        <div class="flex flex-wrap items-center gap-5.5 px-5 py-5">
            <div class="min-w-55 flex-1">
                <p class="kicker text-accent">
                    {i18n.t('tRoundLabel', { n: sheet.round })}
                </p>
                <PageTitle title={i18n.t('tReportResult')} variant="banner" class="mt-2.25" />
                <p class="kicker mt-2.5">
                    {sheet.home.teamName} · {sheet.away.teamName}
                </p>
            </div>

            {#if sheet.status === 'reported'}
                <StatusBadge label={i18n.t('tResultPending')} tone="warn" />
            {:else if played}
                <StatusBadge label={i18n.t('tResultApproved')} tone="positive" />
            {/if}
        </div>
    </Card>

    <form method="POST" action="?/report" use:enhance class="flex flex-col gap-5">
        <MatchResultSide
            side="home"
            team={sheet.home}
            casualties={data.casualties}
            characteristics={data.characteristics}
            disabled={played}
        />
        <MatchResultSide
            side="away"
            team={sheet.away}
            casualties={data.casualties}
            characteristics={data.characteristics}
            disabled={played}
        />

        <div class="flex flex-wrap items-center justify-end gap-3">
            <p class="mr-auto text-note text-ink-faint">{i18n.t('tResultDerivedNote')}</p>
            <Button disabled={played}>{i18n.t('tResultSubmit')}</Button>
        </div>
    </form>
</div>
