import { eq } from 'drizzle-orm';

import { db } from '../index';
import { userTable } from '../schema';

import type { NewUser, User } from '../schema';

export const findByEmail = async (email: string): Promise<User | undefined> =>
    db.query.userTable.findFirst({ where: eq(userTable.email, email.toLowerCase()) });

export const insertUser = async (user: NewUser): Promise<User> => {
    const [created] = await db
        .insert(userTable)
        .values({ ...user, email: user.email.toLowerCase() })
        .returning();
    return created;
};
