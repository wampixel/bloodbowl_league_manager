import {
    countPendingApprovals,
    getVisitorLeagueSummary,
    listLeaguesForUser,
    listPublicLeagues,
} from '$lib/server/db/query/league';

import type { LayoutServerLoad } from './$types';
import type { LeagueSummary } from '$lib/types/league';

const LEAGUE_IN_PATH = /^\/leagues\/([0-9a-fA-F-]{36})(?:\/|$)/;

export const load: LayoutServerLoad = async ({ locals, url }) => {
    const [leagues, published] = await Promise.all([
        locals.user ? listLeaguesForUser(locals.user.uid) : [],
        listPublicLeagues(),
    ]);

    const joined = new Set(leagues.map(league => league.uid));
    const publicLeagues = published.filter(league => !joined.has(league.uid));

    const routeLeague = LEAGUE_IN_PATH.exec(url.pathname)?.[1] ?? null;

    let currentLeague: LeagueSummary | null = routeLeague
        ? [...leagues, ...publicLeagues].find(league => league.uid === routeLeague) ?? null
        : null;

    if (!currentLeague && routeLeague)
        currentLeague = await getVisitorLeagueSummary(routeLeague);

    if (!currentLeague)
        currentLeague = leagues[0] ?? publicLeagues[0] ?? null;

    const pendingApprovals = currentLeague?.role === 'commissioner'
        ? await countPendingApprovals(currentLeague.uid)
        : 0;

    return {
        locale: locals.locale,
        user: locals.user ?? null,
        leagues,
        publicLeagues,
        currentLeague,
        pendingApprovals,
    };
};
