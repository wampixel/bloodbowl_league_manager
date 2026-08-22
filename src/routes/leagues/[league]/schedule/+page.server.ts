import { fail } from '@sveltejs/kit';

import { translate } from '$lib/i18n';
import { generateFixtures, leagueSchedule } from '$lib/server/db/query/match';
import { DEFAULT_KICKOFF_TIME, firstKickoffDay } from '$lib/server/rules/fixtures';
import { leagueAccess, requireCommissioner, requireUser } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';
import type { GenerateError } from '$lib/server/db/query/match';
import type { TranslationKey } from '$lib/i18n';

const GENERATE_ERRORS: Record<GenerateError, TranslationKey> = {
    no_season: 'tScheduleNoSeason',
    too_few_teams: 'tScheduleTooFewTeams',
    season_started: 'tScheduleStarted',
};

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await leagueAccess(params.league, locals);
    const schedule = await leagueSchedule(params.league);

    return {
        leagueName: access.league.name,
        role: access.role,
        defaultKickoffDate: firstKickoffDay(new Date()).toISOString().slice(0, 10),
        defaultKickoffTime: DEFAULT_KICKOFF_TIME,
        schedule,
    };
};

export const actions: Actions = {
    generate: async ({ params, request, locals }) => {
        const user = requireUser(locals);
        await requireCommissioner(params.league, locals);

        const form = await request.formData();
        const date = String(form.get('date') ?? '');
        const time = String(form.get('time') ?? '') || DEFAULT_KICKOFF_TIME;
        const startsAt = new Date(`${date}T${time}`);

        if (Number.isNaN(startsAt.getTime()))
            return fail(400, { message: translate(locals.locale, 'tScheduleBadDate') });

        const result = await generateFixtures(
            params.league,
            user.uid,
            startsAt,
            notice => translate(locals.locale, 'tAuditSchedule', {
                actor: user.username,
                season: notice.season,
                matches: notice.matches,
                rounds: notice.rounds,
            }),
        );

        if (result.error)
            return fail(400, { message: translate(locals.locale, GENERATE_ERRORS[result.error]) });

        return {
            message: translate(locals.locale, 'tScheduleGenerated', {
                matches: result.created,
                rounds: result.rounds,
            }),
        };
    },
};
