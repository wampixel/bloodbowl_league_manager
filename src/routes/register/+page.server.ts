import { fail, redirect } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';

import { translator } from '$lib/i18n';
import { COACH_NAME_MAX, COACH_NAME_MIN, readText } from '$lib/server/form';
import { findByEmail, insertUser } from '$lib/server/db/query/user';
import { rateLimit } from '$lib/server/rateLimit';
import { createSession, setSessionCookie } from '$lib/server/session';

import type { Actions, PageServerLoad } from './$types';

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;
const EMAIL_MAX = 256;

export const load: PageServerLoad = async ({ locals }) => {
    if (locals.user) redirect(303, '/');
    return {};
};

export const actions: Actions = {
    default: async ({ request, cookies, getClientAddress, locals }) => {
        const t = translator(locals);

        const limit = rateLimit(`register:${getClientAddress()}`, 5, 60_000);
        if (limit.limited)
            return fail(429, { email: '', username: '', message: t('tTooManyAttempts') });

        const form = await request.formData();
        const email = readText(form, 'email');
        const username = readText(form, 'username');
        const password = String(form.get('password') ?? '');
        const invalid = { email, username };

        if (!email.includes('@') || email.length > EMAIL_MAX)
            return fail(400, { ...invalid, message: t('tEmailInvalid') });

        if (username.length < COACH_NAME_MIN || username.length > COACH_NAME_MAX)
            return fail(400, { ...invalid, message: t('tCoachNameRequired') });

        if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD)
            return fail(400, {
                ...invalid,
                message: t('tPasswordLength', { min: MIN_PASSWORD, max: MAX_PASSWORD }),
            });

        if (await findByEmail(email))
            return fail(409, { ...invalid, message: t('tEmailTaken') });

        const account = await insertUser({
            email,
            username,
            passphrase: await bcrypt.hash(password, 10),
        });

        setSessionCookie(cookies, await createSession(account.uid));

        redirect(303, '/');
    },
};
