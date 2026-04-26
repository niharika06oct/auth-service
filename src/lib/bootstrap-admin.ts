type AuthAdminApi = {
    createUser: (input: {
        body: {
            email: string;
            password: string;
            name: string;
            role: "admin";
            data: { emailVerified: true };
        };
    }) => Promise<unknown>;
};

export interface BootstrapAdminDeps {
    email: string;
    password: string;
    name: string;
    pool: {
        query: (sql: string, values?: unknown[]) => Promise<{ rows: unknown[] }>;
    };
    adminApi: AuthAdminApi;
    logger?: Pick<Console, "log">;
}

interface ExistingUserRow {
    id: string;
    role: string | null;
}

export async function bootstrapAdminUser({
    email,
    password,
    name,
    pool: dbPool,
    adminApi,
    logger = console,
}: BootstrapAdminDeps): Promise<void> {
    const existing = await dbPool.query('SELECT id, role FROM "user" WHERE email = $1 LIMIT 1', [
        email,
    ]);
    const existingUser = existing.rows[0] as ExistingUserRow | undefined;

    if (existingUser) {
        if (existingUser.role !== "admin") {
            await dbPool.query('UPDATE "user" SET role = $1 WHERE id = $2', [
                "admin",
                existingUser.id,
            ]);
            logger.log(`Promoted bootstrap admin user ${email}`);
        } else {
            logger.log(`Bootstrap admin user ${email} already exists`);
        }
        return;
    }

    await adminApi.createUser({
        body: {
            email,
            password,
            name,
            role: "admin",
            data: { emailVerified: true },
        },
    });
    logger.log(`Created bootstrap admin user ${email}`);
}
