import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';
import { sentEmails } from '../../lib/email.js';
import { createOrg, createUserWithToken } from '../helpers/auth-helpers.js';

describe('Organization CRUD', () => {
    it('creates an org and lists it', async () => {
        const owner = await createUserWithToken(
            `org-owner-${Date.now()}@example.com`,
            'SecureTestPass123!',
            '10.0.5.1'
        );
        const org = await createOrg('Test Corp', `test-org-${Date.now()}`, owner.userId);

        expect(org.id).toBeDefined();
        expect(org.name).toBe('Test Corp');

        const listRes = await app.request('/api/auth/organization/list', {
            headers: { authorization: `Bearer ${owner.token}` },
        });
        expect(listRes.status).toBe(200);
        const orgs = (await listRes.json()) as Array<{ id: string }>;
        expect(Array.isArray(orgs)).toBe(true);
        expect(orgs.some((o) => o.id === org.id)).toBe(true);
    });

    it('invites a member and verifies they appear with the correct role', async () => {
        const owner = await createUserWithToken(
            `invite-owner-${Date.now()}@example.com`,
            'SecureTestPass123!',
            '10.0.5.1'
        );
        const memberEmail = `invite-member-${Date.now()}@example.com`;
        const org = await createOrg('Invite Corp', `invite-org-${Date.now()}`, owner.userId);

        await app.request('/api/auth/organization/set-active', {
            method: 'POST',
            headers: {
                authorization: `Bearer ${owner.token}`,
                'content-type': 'application/json',
            },
            body: JSON.stringify({ organizationId: org.id }),
        });

        const emailCountBefore = sentEmails.length;

        const inviteRes = await app.request('/api/auth/organization/invite-member', {
            method: 'POST',
            headers: {
                authorization: `Bearer ${owner.token}`,
                'content-type': 'application/json',
            },
            body: JSON.stringify({ email: memberEmail, role: 'member' }),
        });
        expect(inviteRes.status).toBe(200);
        const invite = (await inviteRes.json()) as { id: string };
        expect(invite.id).toBeDefined();

        const sentInvite = sentEmails.slice(emailCountBefore).find((e) => e.to === memberEmail);
        expect(sentInvite).toBeDefined();
        expect(sentInvite?.subject).toBe("You've been invited to join Invite Corp");
        expect(sentInvite?.text).toContain('Invite Corp');
        expect(sentInvite?.text).toContain('accept-invitation');
        expect(sentInvite?.html).toContain('<strong>Invite Corp</strong>');
        expect(sentInvite?.html).toContain('accept-invitation');

        const membersRes = await app.request(`/api/auth/organization/get-full-organization?organizationId=${org.id}`, {
            headers: { authorization: `Bearer ${owner.token}` },
        });
        expect(membersRes.status).toBe(200);
        const fullOrg = (await membersRes.json()) as {
            members: Array<{ userId: string; role: string }>;
        };
        const ownerEntry = fullOrg.members?.find((m) => m.userId === owner.userId);
        expect(ownerEntry?.role).toBe('owner');
    });
});
