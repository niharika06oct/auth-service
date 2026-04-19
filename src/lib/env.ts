import { parseEnv } from './env-schema.js';

const result = parseEnv(process.env);

if (!result.success) {
    console.error('Invalid environment variables:');
    const errors = result.error.flatten().fieldErrors;
    for (const [field, messages] of Object.entries(errors)) {
        console.error(`  ${field}: ${messages?.join(', ')}`);
    }
    process.exit(1);
}

export const env = result.data;
export type Env = typeof env;
