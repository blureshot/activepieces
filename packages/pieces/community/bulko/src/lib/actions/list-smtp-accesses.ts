import { createAction } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient } from '../common/client';

type SmtpAccessesResponse = {
  success: boolean;
  items: Array<{
    id: number;
    host: string;
    port: number;
    encryption: string;
    username: string;
    active: boolean;
    email_limit: number;
    emails_sent: number;
    emails_remaining: number;
    expires_at: string | null;
  }>;
};

export const listSmtpAccesses = createAction({
  name: 'list_smtp_accesses',
  classification: 'SEARCH',
  displayName: 'Get SMTP Accesses',
  description: 'List your SMTP relay logins with their usage and limits.',
  audience: 'both',
  aiMetadata: {
    description:
      'Lists the SMTP relay accesses on the Bulko account: host, port, username, active flag, email limit, emails sent, emails remaining and expiry. Use to monitor SMTP relay usage. Read-only and safe to retry.',
    idempotent: true,
  },
  auth: bulkoAuth,
  props: {},
  async run(context) {
    const response = await bulkoClient.get<SmtpAccessesResponse>({
      apiKey: context.auth.secret_text,
      path: '/smtp/accesses',
    });
    return response.items;
  },
});
