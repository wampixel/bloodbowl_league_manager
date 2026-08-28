import { AUDIT_MESSAGE_MAX, auditEntryTable } from '../schema';

import type { Transaction } from '../index';

export const writeAudit = async (
    tx: Transaction,
    league: string,
    actor: string,
    message: string,
): Promise<void> => {
    await tx.insert(auditEntryTable).values({
        league,
        actor,
        message: message.slice(0, AUDIT_MESSAGE_MAX),
    });
};
