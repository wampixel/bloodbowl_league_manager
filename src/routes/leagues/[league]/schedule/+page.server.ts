import { fail } from '@sveltejs/kit';

import { translator } from '$lib/i18n';
import { generateFixtures, leagueSchedule } from '$lib/server/db/query/match';
import { DEFAULT_KICKOFF_TIME, firstKickoffDay, kickoffInstant } from '$lib/server/rules/fixtures';
import { readText } from '$lib/server/form';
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
    const schedule = await leagueSchedule(params.league, locals.user?.uid ?? null);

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
        const t = translator(locals);

        const form = await request.formData();
        const date = readText(form, 'date');
        const time = readText(form, 'time') || DEFAULT_KICKOFF_TIME;
        const offset = Number.parseInt(readText(form, 'tzOffset') || '0', 10);
        const startsAt = Number.isInteger(offset) ? kickoffInstant(date, time, offset) : null;

        if (!startsAt)
            return fail(400, { message: t('tScheduleBadDate') });

        const result = await generateFixtures(
            params.league,
            user.uid,
            startsAt,
            notice => t('tAuditSchedule', {
                actor: user.username,
                season: notice.season,
                matches: notice.matches,
                rounds: notice.rounds,
            }),
        );

        if (result.error)
            return fail(400, { message: t(GENERATE_ERRORS[result.error]) });

        return {
            message: t('tScheduleGenerated', {
                matches: result.created,
                rounds: result.rounds,
            }),
        };
    },
};
