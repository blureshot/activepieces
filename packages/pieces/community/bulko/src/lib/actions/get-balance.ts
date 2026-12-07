import { createAction } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient, BulkoBalanceResponse } from '../common/client';

export const getBalance = createAction({
  name: 'get_balance',
  classification: 'READ',
  displayName: 'Get Balance',
  description: 'Get your email, verification and AI credit balances.',
  audience: 'both',
  aiMetadata: {
    description:
      'Returns the current Bulko credit balances: email credits, email verification credits, AI credits, whether the plan is unlimited, and lifetime emails sent. Use to check that enough credits remain before launching a campaign or verifying a list. Read-only and safe to retry.',
    idempotent: true,
  },
  auth: bulkoAuth,
  props: {},
  async run(context) {
    const response = await bulkoClient.get<BulkoBalanceResponse>({
      apiKey: context.auth.secret_text,
      path: '/account/balance',
    });
    return {
      email_credits: response.balance.email_credits,
      verify_credits: response.balance.verify_credits ?? 0,
      ai_credits: response.balance.ai_credits,
      unlimited: response.balance.unlimited,
      total_emails_sent: response.balance.total_emails_sent,
    };
  },
});
