import { and, eq } from 'drizzle-orm';

import { fail } from '@sveltejs/kit';

import { translate } from '$lib/i18n';
import { db } from '$lib/server/db';
import { teamTable } from '$lib/server/db/schema';
import { hirePlayer, matchSheet } from '$lib/server/db/query/matchSheet';
import { requireLeagueMember, requireUser } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';
import type { HireResult } from '$lib/server/db/query/matchSheet';
import type { TranslationKey } from '$lib/i18n';

const HIRE_ERRORS: Record<NonNullable<HireResult['reason']>, TranslationKey> = {
    squad_full: 'tHireSquadFull',
    no_slot: 'tHireNoSlot',
    too_poor: 'tHireTooPoor',
    unknown_position: 'tHireUnknown',
};

const myTeamOf = async (leagueUid: string, userUid: string): Promise<string | null> => {
    const [team] = await db
        .select({ uid: teamTable.uid })
        .from(teamTable)
        .where(and(eq(teamTable.league, leagueUid), eq(teamTable.owner, userUid)))
        .limit(1);

    return team?.uid ?? null;
};

export const load: PageServerLoad = async ({ params, locals }) => {
    const user = requireUser(locals);
    await requireLeagueMember(params.league, locals);

    const teamUid = await myTeamOf(params.league, user.uid);
    const sheet = teamUid ? await matchSheet(teamUid, locals.locale) : null;

    return { teamUid, sheet };
};

export const actions: Actions = {
    hire: async ({ params, request, locals }) => {
        const user = requireUser(locals);
        await requireLeagueMember(params.league, locals);

        const teamUid = await myTeamOf(params.league, user.uid);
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
};
