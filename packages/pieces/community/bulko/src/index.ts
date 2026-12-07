import { createCustomApiCallAction } from '@activepieces/pieces-common';
import { createPiece, PieceCategory } from '@activepieces/pieces-framework';

import { checkSuppression } from './lib/actions/check-suppression';
import { createVerificationJob } from './lib/actions/create-verification-job';
import { verifyEmail } from './lib/actions/verify-email';
import { getBalance } from './lib/actions/get-balance';
import { getCampaignStats } from './lib/actions/get-campaign-stats';
import { getVerificationJob } from './lib/actions/get-verification-job';
import { importSubscribers } from './lib/actions/import-subscribers';
import { launchCampaign } from './lib/actions/launch-campaign';
import { listReplies } from './lib/actions/list-replies';
import { listSmtpAccesses } from './lib/actions/list-smtp-accesses';
import { bulkoAuth } from './lib/auth';
import { newReply } from './lib/triggers/new-reply';

export const bulko = createPiece({
  displayName: 'Bulko',
  description:
    'Cold email campaigns, SMTP relay and email verification. Launch campaigns, import subscribers, read replies and verify addresses.',
  minimumSupportedRelease: '0.30.0',
  logoUrl: 'https://cdn.activepieces.com/pieces/bulko.png',
  authors: ['blureshot'],
  categories: [PieceCategory.MARKETING, PieceCategory.COMMUNICATION],
  auth: bulkoAuth,
  actions: [
    getBalance,
    verifyEmail,
    createVerificationJob,
    getVerificationJob,
    importSubscribers,
    getCampaignStats,
    listReplies,
    checkSuppression,
    listSmtpAccesses,
    launchCampaign,
    createCustomApiCallAction({
      baseUrl: () => 'https://bulko.io/api/v1',
      auth: bulkoAuth,
      authMapping: async (auth) => ({
        Authorization: `Bearer ${auth.secret_text}`,
      }),
    }),
  ],
  triggers: [newReply],
});
