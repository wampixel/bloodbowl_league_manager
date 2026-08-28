import { translator } from '$lib/i18n';
import {
    adminStats,
    listAuditEntries,
    listPendingApprovals,
} from '$lib/server/db/query/admin';
import { roundSheets } from '$lib/server/db/query/match';
import { activeInvite, issueInvite } from '$lib/server/db/query/invite';
import { approvalActions } from '$lib/server/approvals';
import { requireCommissioner, requireUser } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await requireCommissioner(params.league, locals);

    const [queue, stats, audit, sheets, invite] = await Promise.all([
        listPendingApprovals(params.league, locals.locale),
        adminStats(params.league),
        listAuditEntries(params.league),
        roundSheets(params.league, locals.locale),
        activeInvite(params.league, new Date()),
    ]);

    return {
        invite,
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
    ...approvalActions,

    invite: async ({ params, locals }) => {
        const user = requireUser(locals);
        await requireCommissioner(params.league, locals);

        await issueInvite(params.league, user.uid, new Date());

        return { message: translator(locals)('tInviteIssued') };
    },
};
