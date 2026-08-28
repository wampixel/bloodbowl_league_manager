import type { Locale } from '$lib/i18n';

declare global {
    namespace App {
        interface Locals {
            user?: { uid: string, username: string, email: string }
            locale: Locale
        }
        interface PageState {
            modal?: boolean
            path?: string
        }
    }
}

export {};
