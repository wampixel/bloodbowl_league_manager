import { fail, redirect } from '@sveltejs/kit';

import { translate } from '$lib/i18n';
import {
    createTeam,
    listRosterOptions,
    ownedTeamInLeague,
    teamNameTaken,
    type TeamSelection,
} from '$lib/server/db/query/team';
import { requireLeagueEntry, requireUser } from '$lib/server/guards';
import {
    APOTHECARY_COST,
    ASSISTANT_COACH_COST,
    CHEERLEADER_COST,
    DEDICATED_FANS_COST,
    DEDICATED_FANS_MAX_AT_CREATION,
    DEDICATED_FANS_START,
    MAX_ASSISTANT_COACHES,
    MAX_CHEERLEADERS,
    MAX_PLAYERS,
    MAX_REROLLS,
    MIN_PLAYERS,
    STARTING_TREASURY,
    squadCost,
    staffCost,
    validateTeamBuild,
    type TeamBuildError,
} from '$lib/server/rules/bb2025';

import type { Actions, PageServerLoad } from './$types';
import type { TranslationKey } from '$lib/i18n';
import type { SquadEntry, StaffChoice } from '$lib/server/rules/bb2025';

const NAME_MIN = 3;
const NAME_MAX = 120;
const COACH_MIN = 2;
const COACH_MAX = 60;

const BUILD_ERRORS: Record<TeamBuildError, TranslationKey> = {
    position_limit: 'tPositionLimitError',
    squad_size: 'tSquadSizeError',
    staff_limit: 'tStaffLimitError',
    over_budget: 'tOverBudgetError',
};

const readCount = (value: FormDataEntryValue | null, fallback = 0): number | null => {
    const raw = String(value ?? fallback);
    if (!/^\d+$/.test(raw)) return null;
    return Number.parseInt(raw, 10);
};

export const load: PageServerLoad = async ({ params, locals }) => {
    const user = requireUser(locals);
    const access = await requireLeagueEntry(params.league, locals);

    if (await ownedTeamInLeague(params.league, user.uid))
        redirect(303, `/leagues/${params.league}/my-team`);

    return {
        leagueName: access.league.name,
        coachName: user.username,
        budget: STARTING_TREASURY,
        minPlayers: MIN_PLAYERS,
        maxPlayers: MAX_PLAYERS,
        limits: {
            rerolls: MAX_REROLLS,
            assistantCoaches: MAX_ASSISTANT_COACHES,
            cheerleaders: MAX_CHEERLEADERS,
            dedicatedFansMin: DEDICATED_FANS_START,
            dedicatedFansMax: DEDICATED_FANS_MAX_AT_CREATION,
        },
        costs: {
            apothecary: APOTHECARY_COST,
            assistantCoach: ASSISTANT_COACH_COST,
            cheerleader: CHEERLEADER_COST,
            dedicatedFan: DEDICATED_FANS_COST,
        },
        rosters: await listRosterOptions(locals.locale),
    };
};

export const actions: Actions = {
    default: async ({ params, request, locals }) => {
        const user = requireUser(locals);
        const access = await requireLeagueEntry(params.league, locals);
        const t = (key: TranslationKey) => translate(locals.locale, key);

        const form = await request.formData();
        const name = String(form.get('name') ?? '').trim();
        const coachName = String(form.get('coachName') ?? '').trim();
        const roster = String(form.get('roster') ?? '');
        const status = form.get('intent') === 'draft' ? 'draft' : 'pending';
        const values = { name, coachName, roster };

        if (name.length < NAME_MIN || name.length > NAME_MAX)
            return fail(400, { values, message: t('tTeamNameRequired') });

        if (coachName.length < COACH_MIN || coachName.length > COACH_MAX)
            return fail(400, { values, message: t('tCoachNameRequired') });

        const rosters = await listRosterOptions(locals.locale);
        const chosen = rosters.find(option => option.uid === roster);
        if (!chosen)
            return fail(400, { values, message: t('tRosterRequired') });

        const quantities = new Map<string, number>();
        for (const raw of form.getAll('position')) {
            const [position, quantity] = String(raw).split(':');
            if (!position || !/^\d+$/.test(quantity ?? ''))
                return fail(400, { values, message: t('tPositionLimitError') });
            quantities.set(position, Number.parseInt(quantity, 10));
        }

        const known = new Set(chosen.positions.map(position => position.uid));
        if ([...quantities.keys()].some(position => !known.has(position)))
            return fail(400, { values, message: t('tPositionLimitError') });

        const rerolls = readCount(form.get('rerolls'));
        const assistantCoaches = readCount(form.get('assistantCoaches'));
        const cheerleaders = readCount(form.get('cheerleaders'));
        const dedicatedFans = readCount(form.get('dedicatedFans'), DEDICATED_FANS_START);

        if (rerolls === null
          || assistantCoaches === null
          || cheerleaders === null
          || dedicatedFans === null)
            return fail(400, { values, message: t('tStaffLimitError') });

        const staff: StaffChoice = {
            rerolls,
            rerollCost: chosen.rerollCost,
            apothecary: form.get('apothecary') === 'on',
            assistantCoaches,
            cheerleaders,
            dedicatedFans,
        };

        const entries: SquadEntry[] = chosen.positions.map(position => ({
            cost: position.cost,
            quantity: quantities.get(position.uid) ?? 0,
            max: position.max,
        }));

        const invalid = validateTeamBuild(entries, staff, {
            requireFullSquad: status === 'pending',
            apothecaryAllowed: chosen.apothecary,
        });
        if (invalid)
            return fail(400, { values, message: t(BUILD_ERRORS[invalid]) });

        if (await ownedTeamInLeague(params.league, user.uid))
            return fail(409, { values, message: t('tAlreadyHasTeam') });

        if (await teamNameTaken(params.league, name))
            return fail(409, { values, message: t('tTeamNameTaken') });

        const selection: TeamSelection[] = chosen.positions
            .map(position => ({ position: position.uid, quantity: quantities.get(position.uid) ?? 0 }))
            .filter(entry => entry.quantity > 0);

        const players = selection.reduce((count, entry) => count + entry.quantity, 0);
        const spent = squadCost(entries) + staffCost(staff);

        const outcome = await createTeam({
            league: params.league,
            owner: user.uid,
            name,
            coachName,
            roster: chosen.uid,
            treasury: STARTING_TREASURY - spent,
            rerolls: staff.rerolls,
            apothecary: staff.apothecary,
            assistantCoaches: staff.assistantCoaches,
            cheerleaders: staff.cheerleaders,
            dedicatedFans: staff.dedicatedFans,
            selection,
            status,
            approvalSummary: `${chosen.label} · ${translate(locals.locale, 'tPlayersCount', { count: players })} · ${Math.round(spent / 1000)}k`,
            joinAsCoach: !access.isMember,
        });

        if (!outcome.created)
            return fail(409, { values, message: t('tAlreadyHasTeam') });

        redirect(303, '/me/teams');
    },
};
