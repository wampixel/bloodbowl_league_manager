<script lang="ts">
    import { untrack } from 'svelte';

    import { enhance } from '$app/forms';
    import { resolve } from '$app/paths';

    import { useI18n } from '$lib/i18n/context';
    import Button from '$lib/components/ui/button.svelte';
    import Card from '$lib/components/ui/card.svelte';
    import { buttonClass } from '$lib/components/ui/buttonStyles';
    import Field from '$lib/components/ui/field.svelte';
    import PageTitle from '$lib/components/ui/pageTitle.svelte';
    import Segmented from '$lib/components/ui/segmented.svelte';

    import type { Snippet } from 'svelte';
    import type { ActionData, PageData } from './$types';

    interface Props {
        data: PageData
        form: ActionData
    }

    let { data, form }: Props = $props();

    const i18n = useI18n();

    let visibility = $state(untrack(() => form?.values.visibility ?? 'public'));
    let opponentRosters = $state(untrack(() => form?.values.opponentRosters ?? 'visible'));
    let joinMode = $state(untrack(() => form?.values.joinMode ?? 'invite'));

    let backLeague = $derived(data.currentLeague?.uid ?? null);
</script>

{#snippet setting(title: string, help: string, control: Snippet, divider = true)}
    <div
        class="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-5
            {divider ? 'border-b border-rule' : ''}"
    >
        <div class="min-w-55 shrink grow basis-65">
            <p class="text-label font-semibold text-ink">{title}</p>
            <p class="mt-0.75 text-help leading-relaxed text-ink-muted">{help}</p>
        </div>
        {@render control()}
    </div>
{/snippet}

{#snippet visibilityControl()}
    <Segmented
        name="visibility"
        label={i18n.t('tLeagueVisibility')}
        bind:value={visibility}
        options={[
            { value: 'public', label: i18n.t('tPublic') },
            { value: 'private', label: i18n.t('tPrivate') },
        ]}
    />
{/snippet}

{#snippet rostersControl()}
    <Segmented
        name="opponentRosters"
        label={i18n.t('tOpponentRosters')}
        bind:value={opponentRosters}
        options={[
            { value: 'visible', label: i18n.t('tVisible') },
            { value: 'hidden', label: i18n.t('tHidden') },
        ]}
    />
{/snippet}

{#snippet joinControl()}
    <Segmented
        name="joinMode"
        label={i18n.t('tJoining')}
        bind:value={joinMode}
        options={[
            { value: 'invite', label: i18n.t('tInviteApproval') },
            { value: 'open', label: i18n.t('tOpen') },
        ]}
    />
{/snippet}

<form method="POST" use:enhance class="flex max-w-205 flex-col gap-5">
    <PageTitle
        title={i18n.t('createLeague')}
        kicker={i18n.t('tCreateLeagueKicker')}
        kickerTone="accent"
        subtitle={i18n.t('tCreateLeagueSub')}
    />

    {#if form?.message}
        <p
            class="rounded-control border border-accent-edge bg-accent-soft px-3 py-2
                text-body text-accent"
            role="alert"
        >{form.message}</p>
    {/if}

    <Card>
        <div class="grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-4">
            <Field
                label={i18n.t('tLeagueName')}
                name="name"
                required
                minlength={3}
                maxlength={120}
                value={form?.values.name ?? ''}
                placeholder="Ironvale Open"
            />

            <Field
                label={i18n.t('tSeasonLength')}
                name="rounds"
                type="number"
                inputmode="numeric"
                required
                min={1}
                max={38}
                value={form?.values.rounds ?? data.defaults.rounds}
                hint={i18n.t('tSeasonLengthHint')}
            />

            <Field
                label={i18n.t('tDivisions')}
                name="divisions"
                maxlength={200}
                value={form?.values.divisions ?? ''}
                placeholder="Iron, Cinder"
                hint={i18n.t('tDivisionsHint')}
            />

            <Field
                label={i18n.t('tTvCap')}
                name="tvCap"
                type="number"
                inputmode="numeric"
                required
                min={100}
                max={5000}
                step={10}
                value={form?.values.tvCap ?? data.defaults.tvCapK}
                hint={i18n.t('tTvCapHint')}
            />
        </div>
    </Card>

    <Card title={i18n.t('tVisibility')} padded={false}>
        {@render setting(
            i18n.t('tLeagueVisibility'),
            i18n.t('tLeagueVisibilityHelp'),
            visibilityControl,
        )}
        {@render setting(
            i18n.t('tOpponentRosters'),
            i18n.t('tOpponentRostersHelp'),
            rostersControl,
        )}
        {@render setting(i18n.t('tJoining'), i18n.t('tJoiningHelp'), joinControl, false)}
    </Card>

    <div class="flex flex-wrap gap-2.25">
        <Button type="submit">{i18n.t('tCreateLeagueBtn')}</Button>

        {#if backLeague}
            <a
                href={resolve('/leagues/[league]/standings', { league: backLeague })}
                class={buttonClass('secondary')}
            >{i18n.t('tCancel')}</a>
        {:else}
            <a href={resolve('/me/teams')} class={buttonClass('secondary')}>
                {i18n.t('tCancel')}
            </a>
        {/if}
    </div>
</form>
