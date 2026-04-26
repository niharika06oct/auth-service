import { describe, expect, it, vi } from "vitest";
import { type BootstrapAdminDeps, bootstrapAdminUser } from "../../lib/bootstrap-admin.js";

function buildDeps(overrides?: {
    existingUser?: { id: string; role: string | null };
}): BootstrapAdminDeps & {
    query: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
} {
    const query = vi.fn(async (sql: string) => {
        if (sql.startsWith("SELECT")) {
            return { rows: overrides?.existingUser ? [overrides.existingUser] : [] };
        }
        return { rows: [] };
    });
    const createUser = vi.fn(async () => ({ user: { id: "user_123" } }));

    return {
        email: "admin@example.com",
        password: "SecureAdminPass123!",
        name: "Root Admin",
        pool: { query },
        adminApi: { createUser },
        logger: { log: vi.fn() },
        query,
        createUser,
    };
}

describe("bootstrapAdminUser", () => {
    it("creates an admin user when the email does not exist", async () => {
        const deps = buildDeps();

        await bootstrapAdminUser(deps);

        expect(deps.query).toHaveBeenCalledWith(
            'SELECT id, role FROM "user" WHERE email = $1 LIMIT 1',
            ["admin@example.com"],
        );
        expect(deps.createUser).toHaveBeenCalledWith({
            body: {
                email: "admin@example.com",
                password: "SecureAdminPass123!",
                name: "Root Admin",
                role: "admin",
                data: { emailVerified: true },
            },
        });
    });

    it("promotes an existing non-admin user", async () => {
        const deps = buildDeps({ existingUser: { id: "user_123", role: "user" } });

        await bootstrapAdminUser(deps);

        expect(deps.query).toHaveBeenCalledWith('UPDATE "user" SET role = $1 WHERE id = $2', [
            "admin",
            "user_123",
        ]);
        expect(deps.createUser).not.toHaveBeenCalled();
    });

    it("leaves an existing admin user unchanged", async () => {
        const deps = buildDeps({ existingUser: { id: "user_123", role: "admin" } });

        await bootstrapAdminUser(deps);

        expect(deps.query).toHaveBeenCalledTimes(1);
        expect(deps.createUser).not.toHaveBeenCalled();
    });
});
