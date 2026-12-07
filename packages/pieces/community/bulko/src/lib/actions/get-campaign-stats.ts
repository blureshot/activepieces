import { createAction, Property } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient } from '../common/client';

type CampaignStatsResponse = {
  success: boolean;
  campaign: {
    id: number;
    name: string;
    status: string;
    recipients: number;
    sent: number;
    failed: number;
    opened: number;
    clicked: number;
    replies: number;
    bounces: number;
    unsubscribed: number;
    created_at: string;
    completed_at: string | null;
  };
};

export const getCampaignStats = createAction({
  name: 'get_campaign_stats',
  classification: 'READ',
  displayName: 'Get Campaign Stats',
  description: 'Get delivery and engagement statistics for a campaign.',
  audience: 'both',
  aiMetadata: {
    description:
      'Returns the status and counters of one Bulko campaign by id: recipients, sent, failed, opened, clicked, replies, bounces and unsubscribed. Use to monitor a campaign after launch. Read-only and safe to retry.',
    idempotent: true,
  },
  auth: bulkoAuth,
  props: {
    campaignId: Property.Number({
      displayName: 'Campaign ID',
      description:
        'The numeric id of the campaign, returned by Launch Campaign or shown in the campaign URL in the dashboard.',
      required: true,
    }),
  },
  async run(context) {
    const response = await bulkoClient.get<CampaignStatsResponse>({
      apiKey: context.auth.secret_text,
      path: `/campaigns/${Math.trunc(context.propsValue.campaignId)}/stats`,
    });
    return response.campaign;
  },
});
