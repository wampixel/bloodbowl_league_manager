import { fail } from '@sveltejs/kit';

import { translate } from '$lib/i18n';
import {
    adminStats,
    approveApproval,
    listAuditEntries,
    listPendingApprovals,
    rejectApproval,
} from '$lib/server/db/query/admin';
import { requireCommissioner, requireUser } from '$lib/server/guards';

import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
    const access = await requireCommissioner(params.league, locals);

    const [queue, stats, audit] = await Promise.all([
        listPendingApprovals(params.league, locals.locale),
        adminStats(params.league),
        listAuditEntries(params.league),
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
    };
};

const resolve = async (
    decide: typeof approveApproval,
    auditKey: 'tAuditApproved' | 'tAuditRejected',
    doneKey: 'tTeamApproved' | 'tTeamRejected',
    params: { league: string },
    request: Request,
    locals: App.Locals,
) => {
    const user = requireUser(locals);
    await requireCommissioner(params.league, locals);

    const form = await request.formData();
    const approval = String(form.get('approval') ?? '');

    const outcome = await decide(
        params.league,
        approval,
        user.uid,
        title => translate(locals.locale, auditKey, { actor: user.username, title }),
    );

    if (!outcome.resolved)
        return fail(404, { message: translate(locals.locale, 'tApprovalGone') });

    return { message: translate(locals.locale, doneKey, { title: outcome.title }) };
};

export const actions: Actions = {
    approve: ({ params, request, locals }) =>
        resolve(approveApproval, 'tAuditApproved', 'tTeamApproved', params, request, locals),
    reject: ({ params, request, locals }) =>
        resolve(rejectApproval, 'tAuditRejected', 'tTeamRejected', params, request, locals),
};
