import { createAction, Property } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient } from '../common/client';

type SuppressionResponse = {
  success: boolean;
  email: string;
  suppressed: boolean;
  type: string | null;
};

export const checkSuppression = createAction({
  name: 'check_suppression',
  classification: 'READ',
  displayName: 'Check Suppression',
  description:
    'Check whether an address is on your suppression list (unsubscribed, hard bounce or complaint).',
  audience: 'both',
  aiMetadata: {
    description:
      'Checks one email address against your Bulko suppression list and returns whether it is suppressed and why (unsubscribed, hard_bounce or complaint). Use before adding an address to a list or sending to it. Read-only and safe to retry.',
    idempotent: true,
  },
  auth: bulkoAuth,
  props: {
    email: Property.ShortText({
      displayName: 'Email Address',
      description: 'The address to look up.',
      required: true,
    }),
  },
  async run(context) {
    const response = await bulkoClient.get<SuppressionResponse>({
      apiKey: context.auth.secret_text,
      path: '/suppressions/check',
      queryParams: { email: context.propsValue.email.trim() },
    });
    return {
      email: response.email,
      suppressed: response.suppressed,
      type: response.type,
    };
  },
});
