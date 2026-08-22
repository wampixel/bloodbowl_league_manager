import { dev } from '$app/environment';
import { fail, redirect } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';

import { findByEmail, insertUser } from '$lib/server/db/query/user';
import { rateLimit } from '$lib/server/rateLimit';
import { SESSION_COOKIE, SESSION_DURATION_MS, createSession } from '$lib/server/session';

import type { Actions, PageServerLoad } from './$types';

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;

export const load: PageServerLoad = async ({ locals }) => {
    if (locals.user) redirect(303, '/');
    return {};
};

export const actions: Actions = {
    default: async ({ request, cookies, getClientAddress }) => {
        const limit = rateLimit(`register:${getClientAddress()}`, 5, 60_000);
        if (limit.limited)
            return fail(429, { email: '', username: '', message: 'Trop de tentatives, réessayez plus tard.' });

        const form = await request.formData();
        const email = String(form.get('email') ?? '').trim();
        const username = String(form.get('username') ?? '').trim();
        const password = String(form.get('password') ?? '');
        const invalid = { email, username };

        if (!email.includes('@') || email.length > 256)
            return fail(400, { ...invalid, message: 'E-mail invalide.' });

        if (username.length < 2 || username.length > 60)
            return fail(400, { ...invalid, message: 'Le nom de coach doit faire 2 à 60 caractères.' });

        if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD)
            return fail(400, { ...invalid, message: `Le mot de passe doit faire ${MIN_PASSWORD} à ${MAX_PASSWORD} caractères.` });

        if (await findByEmail(email))
            return fail(409, { ...invalid, message: 'Un compte existe déjà avec cet e-mail.' });

        const account = await insertUser({
            email,
            username,
            passphrase: await bcrypt.hash(password, 10),
        });

        const token = await createSession(account.uid);
        cookies.set(SESSION_COOKIE, token, {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            secure: !dev,
            maxAge: SESSION_DURATION_MS / 1000,
        });

        redirect(303, '/');
    },
};
