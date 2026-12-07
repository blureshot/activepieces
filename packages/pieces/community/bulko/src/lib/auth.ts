import { PieceAuth } from '@activepieces/pieces-framework';

import { bulkoClient, BulkoBalanceResponse } from './common/client';

export const bulkoAuth = PieceAuth.SecretText({
  displayName: 'API Key',
  description: `To get your API key:
1. Sign in to your Bulko account at https://bulko.io.
2. Open the API keys section of the dashboard and create a new key.
3. Copy the key (it starts with \`bulko_live_\`) and paste it here. It is shown only once.`,
  required: true,
  validate: async ({ auth }) => {
    try {
      const response = await bulkoClient.get<BulkoBalanceResponse>({
        apiKey: auth,
        path: '/account/balance',
      });
      if (!response?.balance) {
        return {
          valid: false,
          error: 'Unexpected response while validating the Bulko API key.',
        };
      }
      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to validate the Bulko API key.',
      };
    }
  },
});
