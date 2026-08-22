import { fail } from '@sveltejs/kit';

import { translate } from '$lib/i18n';
import { hirePlayer, matchSheet } from '$lib/server/db/query/matchSheet';
import { nextFixture, submitLineup } from '$lib/server/db/query/match';
import { ownedTeamInLeague } from '$lib/server/db/query/team';
import { requireLeagueMember, requireUser } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';
import type { HireResult } from '$lib/server/db/query/matchSheet';
import type { LineupError } from '$lib/server/db/query/match';
import type { TranslationKey } from '$lib/i18n';

const HIRE_ERRORS: Record<NonNullable<HireResult['reason']>, TranslationKey> = {
    squad_full: 'tHireSquadFull',
    no_slot: 'tHireNoSlot',
    too_poor: 'tHireTooPoor',
    unknown_position: 'tHireUnknown',
};

const LINEUP_ERRORS: Record<LineupError, TranslationKey> = {
    not_playing: 'tSheetNotPlaying',
    locked: 'tSheetLocked',
    squad_size: 'tSheetSquadSize',
    unavailable_player: 'tSheetUnavailable',
};

export const load: PageServerLoad = async ({ params, locals }) => {
    const user = requireUser(locals);
    await requireLeagueMember(params.league, locals);

    const teamUid = await ownedTeamInLeague(params.league, user.uid);
    if (!teamUid) return { sheet: null, fixture: null };

    const [sheet, fixture] = await Promise.all([
        matchSheet(teamUid, locals.locale),
        nextFixture(teamUid),
    ]);

    return { sheet, fixture };
};

export const actions: Actions = {
    hire: async ({ params, request, locals }) => {
        const user = requireUser(locals);
        await requireLeagueMember(params.league, locals);

        const teamUid = await ownedTeamInLeague(params.league, user.uid);
        if (!teamUid)
            return fail(404, { message: translate(locals.locale, 'tNoTeamInLeague') });

        const form = await request.formData();
        const position = String(form.get('position') ?? '');
        const label = String(form.get('label') ?? '');

        const result = await hirePlayer(teamUid, user.uid, position);

        if (!result.hired)
            return fail(400, {
                message: translate(locals.locale, HIRE_ERRORS[result.reason ?? 'unknown_position']),
            });

        return { message: translate(locals.locale, 'tHired', { position: label }) };
    },

    submit: async ({ params, request, locals }) => {
        const user = requireUser(locals);
        await requireLeagueMember(params.league, locals);

        const teamUid = await ownedTeamInLeague(params.league, user.uid);
        if (!teamUid)
            return fail(404, { message: translate(locals.locale, 'tNoTeamInLeague') });

        const form = await request.formData();
        const match = String(form.get('match') ?? '');
        const players = form.getAll('player').map(String);

        const result = await submitLineup(
            match,
            teamUid,
            user.uid,
            players,
            notice => translate(locals.locale, 'tAuditSheet', {
                actor: user.username,
                round: notice.round,
                count: notice.count,
            }),
        );

        if (result.error)
            return fail(400, {
                message: translate(locals.locale, LINEUP_ERRORS[result.error]),
            });

        return {
            message: translate(locals.locale, 'tSheetSubmitted', { count: result.submitted }),
        };
    },
};
