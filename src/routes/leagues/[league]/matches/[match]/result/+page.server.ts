import { error, fail } from '@sveltejs/kit';

import { translator } from '$lib/i18n';
import { reportResult, resultSheet } from '$lib/server/db/query/matchResult';
import { requireLeagueMember, requireUser } from '$lib/server/guards';
import { CASUALTY_OUTCOME, CHARACTERISTIC } from '$lib/server/rules/bb2025';

import type { Actions, PageServerLoad } from './$types';
import type { CasualtyOutcome, Characteristic } from '$lib/server/rules/bb2025';
import type {
    PerformanceInput,
    ReportError,
    ResultInput,
    SideInput,
} from '$lib/server/db/query/matchResult';
import type { TranslationKey } from '$lib/i18n';

const REPORT_ERRORS: Record<ReportError, TranslationKey> = {
    not_playing: 'tResultNotYours',
    already_played: 'tResultAlreadyPlayed',
    unknown_player: 'tResultUnknownPlayer',
    bad_roll: 'tResultBadRoll',
    bad_tally: 'tResultBadTally',
    stray_lasting_injury: 'tResultStrayInjury',
    too_many_mvp: 'tResultTooManyMvp',
};

const tally = (form: FormData, field: string): number => {
    const raw = String(form.get(field) ?? '').trim();
    return raw === '' ? 0 : Number(raw);
};

const sideInput = (form: FormData, side: 'home' | 'away'): SideInput => ({
    attendance: tally(form, `${side}:attendance`),
    fansRoll: tally(form, `${side}:roll`),
    noStalling: form.get(`${side}:stalling`) === 'on',
});

const casualtyOf = (raw: string): CasualtyOutcome | null =>
    CASUALTY_OUTCOME.find(outcome => outcome === raw) ?? null;

const characteristicOf = (raw: string): Characteristic | null =>
    CHARACTERISTIC.find(name => name === raw) ?? null;

export const load: PageServerLoad = async ({ params, locals }) => {
    const user = requireUser(locals);
    await requireLeagueMember(params.league, locals);

    const sheet = await resultSheet(params.match, locals.locale);
    if (!sheet || sheet.leagueUid !== params.league) error(404, 'Match not found');

    if (sheet.home.owner !== user.uid && sheet.away.owner !== user.uid)
        error(403, 'This match belongs to other coaches');

    return {
        sheet,
        casualties: [...CASUALTY_OUTCOME],
        characteristics: [...CHARACTERISTIC],
    };
};

export const actions: Actions = {
    report: async ({ params, request, locals }) => {
        const user = requireUser(locals);
        await requireLeagueMember(params.league, locals);
        const t = translator(locals);

        const form = await request.formData();

        const mvp = new Set(
            (['home', 'away'] as const)
                .map(side => String(form.get(`mvp:${side}`) ?? ''))
                .filter(Boolean),
        );

        const performances: PerformanceInput[] = form
            .getAll('player')
            .map(String)
            .map(player => ({
                player,
                touchdowns: tally(form, `p:${player}:td`),
                completions: tally(form, `p:${player}:comp`),
                deflections: tally(form, `p:${player}:defl`),
                interceptions: tally(form, `p:${player}:int`),
                casualties: tally(form, `p:${player}:cas`),
                mvp: mvp.has(player),
                casualty: casualtyOf(String(form.get(`cas:${player}`) ?? '')),
                lastingInjury: characteristicOf(String(form.get(`inj:${player}`) ?? '')),
            }));

        const input: ResultInput = {
            home: sideInput(form, 'home'),
            away: sideInput(form, 'away'),
            performances,
        };

        const result = await reportResult(
            params.match,
            user.uid,
            input,
            notice => t('tAuditResult', {
                actor: user.username,
                round: notice.round,
                home: notice.home,
                away: notice.away,
                homeScore: notice.homeScore,
                awayScore: notice.awayScore,
            }),
        );

        if (!result.reported)
            return fail(400, { message: t(REPORT_ERRORS[result.reason]) });

        return { reported: true, message: t('tResultReported', { title: result.title }) };
    },
};
