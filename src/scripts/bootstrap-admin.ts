import { auth } from "../auth.js";
import { pool } from "../db.js";
import { bootstrapAdminUser } from "../lib/bootstrap-admin.js";

const DEFAULT_ADMIN_NAME = "Admin";

interface BootstrapAdminArgs {
    email: string;
    password: string;
    name: string;
}

function readFlag(args: string[], flag: string): string | undefined {
    const inlinePrefix = `${flag}=`;
    const inline = args.find((arg) => arg.startsWith(inlinePrefix));
    if (inline) return inline.slice(inlinePrefix.length);

    const index = args.indexOf(flag);
    if (index === -1) return undefined;

    const value = args[index + 1];
    return value && !value.startsWith("--") ? value : undefined;
}

function parseArgs(args: string[]): BootstrapAdminArgs {
    const email = readFlag(args, "--email");
    const password = readFlag(args, "--password");
    const name = readFlag(args, "--name") ?? DEFAULT_ADMIN_NAME;

    if (!email || !password) {
        throw new Error(
            "Usage: bootstrap-admin --email <admin-email> --password <admin-password> [--name <admin-name>]",
        );
    }

    return { email, password, name };
}

async function main(): Promise<void> {
    const args = parseArgs(process.argv.slice(2));

    await bootstrapAdminUser({
        email: args.email,
        password: args.password,
        name: args.name,
        pool,
        adminApi: auth.api,
    });
}

main()
    .catch((err) => {
        console.error("Fatal: failed to bootstrap admin user:", err);
        process.exitCode = 1;
    })
    .finally(async () => {
        await pool.end();
    });
