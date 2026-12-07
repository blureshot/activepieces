import { createAction, Property } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient, BulkoVerifyResponse } from '../common/client';

export const verifyEmail = createAction({
  name: 'verify_email',
  classification: 'READ',
  displayName: 'Verify Email Address',
  description:
    'Check in real time whether an email address is valid, risky or disposable (uses 1 verification credit).',
  audience: 'both',
  aiMetadata: {
    description:
      'Verifies one email address in real time and returns a status (valid, invalid, accept_all or unknown), a score, flags such as disposable or role, and a typo suggestion. Use for a single address; for a list use Create Email Verification Job. Consumes 1 verification credit per call (unknown results are refunded).',
    idempotent: true,
  },
  auth: bulkoAuth,
  props: {
    email: Property.ShortText({
      displayName: 'Email Address',
      description: 'The email address to verify.',
      required: true,
    }),
  },
  async run(context) {
    const response = await bulkoClient.post<BulkoVerifyResponse>({
      apiKey: context.auth.secret_text,
      path: '/verify',
      body: { email: context.propsValue.email.trim() },
    });
    return {
      email: response.result.email,
      status: response.result.status,
      score: response.result.score,
      reason: response.result.reason,
      flags: response.result.flags,
      suggestion: response.result.suggestion,
      mx: response.result.mx,
      is_free: response.result.free,
      is_role: response.result.role,
      is_disposable: response.result.disposable,
      credits_left: response.credits_left,
    };
  },
});
