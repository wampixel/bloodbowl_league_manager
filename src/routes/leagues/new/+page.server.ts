import { fail, redirect } from '@sveltejs/kit';

import { translate } from '$lib/i18n';
import { createLeague, ownsLeagueNamed } from '$lib/server/db/query/league';
import { requireUser } from '$lib/server/guards';
import { rateLimit } from '$lib/server/rateLimit';

import type { Actions, PageServerLoad } from './$types';
import type { TranslationKey } from '$lib/i18n';

const NAME_MIN = 3;
const NAME_MAX = 120;
const ROUNDS_MIN = 1;
const ROUNDS_MAX = 38;
const ROUNDS_DEFAULT = 9;
const DIVISIONS_MAX = 8;
const DIVISION_NAME_MAX = 60;
const TV_CAP_MIN_K = 100;
const TV_CAP_MAX_K = 5000;
const TV_CAP_DEFAULT_K = 1250;

interface FormValues {
    name: string
    rounds: string
    divisions: string
    tvCap: string
    visibility: 'public' | 'private'
    opponentRosters: 'visible' | 'hidden'
    joinMode: 'invite' | 'open'
}

const parseDivisions = (raw: string): string[] | null => {
    const names = raw.split(',').map(name => name.trim()).filter(Boolean);
    if (names.length > DIVISIONS_MAX) return null;
    if (names.some(name => name.length > DIVISION_NAME_MAX)) return null;

    const unique = new Set(names.map(name => name.toLocaleLowerCase()));
    if (unique.size !== names.length) return null;

    return names;
};

const parseCount = (raw: string, min: number, max: number): number | null => {
    if (!/^\d+$/.test(raw)) return null;
    const value = Number.parseInt(raw, 10);
    return value >= min && value <= max ? value : null;
};

export const load: PageServerLoad = async ({ locals }) => {
    requireUser(locals);
    return {
        defaults: {
            rounds: ROUNDS_DEFAULT,
            tvCapK: TV_CAP_DEFAULT_K,
        },
    };
};

export const actions: Actions = {
    default: async ({ request, locals }) => {
        const user = requireUser(locals);
        const t = (key: TranslationKey) => translate(locals.locale, key);

        const form = await request.formData();
        const name = String(form.get('name') ?? '').trim();
        const rounds = String(form.get('rounds') ?? '').trim();
        const divisions = String(form.get('divisions') ?? '').trim();
        const tvCap = String(form.get('tvCap') ?? '').trim();
        const visibility = form.get('visibility') === 'private' ? 'private' : 'public';
        const opponentRosters = form.get('opponentRosters') === 'hidden' ? 'hidden' : 'visible';
        const joinMode = form.get('joinMode') === 'open' ? 'open' : 'invite';

        const values: FormValues = {
            name,
            rounds,
            divisions,
            tvCap,
            visibility,
            opponentRosters,
            joinMode,
        };

        if (rateLimit(`league:create:${user.uid}`, 5, 60_000).limited)
            return fail(429, { values, message: t('tTooManyAttempts') });

        if (name.length < NAME_MIN || name.length > NAME_MAX)
            return fail(400, { values, message: t('tLeagueNameRequired') });

        const roundCount = parseCount(rounds, ROUNDS_MIN, ROUNDS_MAX);
        if (roundCount === null)
            return fail(400, { values, message: t('tSeasonLengthInvalid') });

        const divisionNames = parseDivisions(divisions);
        if (divisionNames === null)
            return fail(400, { values, message: t('tDivisionsInvalid') });

        const tvCapK = parseCount(tvCap, TV_CAP_MIN_K, TV_CAP_MAX_K);
        if (tvCapK === null)
            return fail(400, { values, message: t('tTvCapInvalid') });

        if (await ownsLeagueNamed(user.uid, name))
            return fail(409, { values, message: t('tLeagueNameTaken') });

        const uid = await createLeague({
            owner: user.uid,
            name,
            rounds: roundCount,
            divisions: divisionNames,
            tvCap: tvCapK * 1000,
            visibility,
            opponentRostersVisible: opponentRosters === 'visible',
            joinMode,
        });

        redirect(303, `/leagues/${uid}/standings`);
    },
};
