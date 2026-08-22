import {
    adminStats,
    listAuditEntries,
    listPendingApprovals,
} from '$lib/server/db/query/admin';
import { roundSheets } from '$lib/server/db/query/match';
import { resolveApprovalForm } from '$lib/server/approvals';
import { requireCommissioner } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await requireCommissioner(params.league, locals);

    const [queue, stats, audit, sheets] = await Promise.all([
        listPendingApprovals(params.league, locals.locale),
        adminStats(params.league),
        listAuditEntries(params.league),
        roundSheets(params.league, locals.locale),
    ]);

    return {
        leagueName: access.league.name,
        tvCap: access.league.tv_cap,
        visibility: access.league.visibility,
        joinMode: access.league.join_mode,
        opponentRostersVisible: access.league.opponent_rosters_visible,
        queue,
        stats,
        audit,
        sheets,
    };
};

export const actions: Actions = {
    approve: ({ params, request, locals }) =>
        resolveApprovalForm('approve', params.league, request, locals),
    reject: ({ params, request, locals }) =>
        resolveApprovalForm('reject', params.league, request, locals),
};
