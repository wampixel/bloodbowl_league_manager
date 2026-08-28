import { fail } from '@sveltejs/kit';

import { translator } from '$lib/i18n';
import { hirePlayer, matchSheet, takeOnJourneymen } from '$lib/server/db/query/matchSheet';
import { nextFixture, submitLineup } from '$lib/server/db/query/match';
import { ownedTeamAccess } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';
import type { HireError, JourneymanError } from '$lib/server/db/query/matchSheet';
import type { LineupError } from '$lib/server/db/query/match';
import type { TranslationKey } from '$lib/i18n';

const HIRE_ERRORS: Record<HireError, TranslationKey> = {
    squad_full: 'tHireSquadFull',
    no_slot: 'tHireNoSlot',
    too_poor: 'tHireTooPoor',
    unknown_position: 'tHireUnknown',
};

const JOURNEYMAN_ERRORS: Record<JourneymanError, TranslationKey> = {
    not_short: 'tJourneymenNotShort',
    squad_full: 'tHireSquadFull',
    unknown_position: 'tJourneymenUnknown',
};

const LINEUP_ERRORS: Record<LineupError, TranslationKey> = {
    not_playing: 'tSheetNotPlaying',
    locked: 'tSheetLocked',
    squad_size: 'tSheetSquadSize',
    unavailable_player: 'tSheetUnavailable',
};

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await ownedTeamAccess(params.league, locals);
    if (!access.owned) return { sheet: null, fixture: null };

    const [sheet, fixture] = await Promise.all([
        matchSheet(access.teamUid, locals.locale),
        nextFixture(access.teamUid),
    ]);

    return { sheet, fixture };
};

export const actions: Actions = {
    hire: async ({ params, request, locals }) => {
        const t = translator(locals);

        const access = await ownedTeamAccess(params.league, locals);
        if (!access.owned)
            return fail(404, { message: t('tNoTeamInLeague') });

        const { user, teamUid } = access;
        const form = await request.formData();
        const position = String(form.get('position') ?? '');
        const label = String(form.get('label') ?? '');

        const result = await hirePlayer(teamUid, user.uid, position);

        if (!result.hired)
            return fail(400, {
                message: t(HIRE_ERRORS[result.reason]),
            });

        return { message: t('tHired', { position: label }) };
    },

    journeymen: async ({ params, request, locals }) => {
        const t = translator(locals);

        const access = await ownedTeamAccess(params.league, locals);
        if (!access.owned)
            return fail(404, { message: t('tNoTeamInLeague') });

        const { user, teamUid } = access;
        const form = await request.formData();
        const position = String(form.get('position') ?? '');

        const result = await takeOnJourneymen(teamUid, user.uid, position);

        if (!result.taken)
            return fail(400, {
                message: t(JOURNEYMAN_ERRORS[result.reason]),
            });

        return { message: t('tJourneymenTaken', { count: result.count }) };
    },

    submit: async ({ params, request, locals }) => {
        const t = translator(locals);

        const access = await ownedTeamAccess(params.league, locals);
        if (!access.owned)
            return fail(404, { message: t('tNoTeamInLeague') });

        const { user, teamUid } = access;
        const form = await request.formData();
        const match = String(form.get('match') ?? '');
        const players = form.getAll('player').map(String);

        const result = await submitLineup(
            match,
            teamUid,
            user.uid,
            players,
            notice => t('tAuditSheet', {
                actor: user.username,
                round: notice.round,
                count: notice.count,
            }),
        );

        if (result.error)
            return fail(400, {
                message: t(LINEUP_ERRORS[result.error]),
            });

        return {
            message: t('tSheetSubmitted', { count: result.submitted }),
        };
    },
};
