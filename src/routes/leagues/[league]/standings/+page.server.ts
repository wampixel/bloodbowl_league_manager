import { and, eq } from 'drizzle-orm';

import { db } from '$lib/server/db';
import { teamTable } from '$lib/server/db/schema';
import { getActiveSeason } from '$lib/server/db/query/league';
import { leagueLeaders, leagueStandings } from '$lib/server/db/query/standings';
import { leagueAccess } from '$lib/server/guards';

import type { PageServerLoad } from './$types';

const coachDivision = async (
    leagueUid: string,
    userUid: string | undefined,
): Promise<string | null> => {
    if (!userUid) return null;

    const [team] = await db
        .select({ division: teamTable.division })
        .from(teamTable)
        .where(and(
            eq(teamTable.league, leagueUid),
            eq(teamTable.owner, userUid),
            eq(teamTable.status, 'active'),
        ))
        .limit(1);

    return team?.division ?? null;
};

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await leagueAccess(params.league, locals);

    const [standings, leaders, season, division] = await Promise.all([
        leagueStandings(params.league, locals.locale),
        leagueLeaders(params.league, locals.locale),
        getActiveSeason(params.league),
        coachDivision(params.league, locals.user?.uid),
    ]);

    return {
        leagueName: access.league.name,
        seasonNumber: season?.number ?? 1,
        myDivision: division,
        standings,
        leaders,
    };
};
