import {
  DedupeStrategy,
  Polling,
  pollingHelper,
} from '@activepieces/pieces-common';
import {
  AppConnectionValueForAuthProperty,
  createTrigger,
  Property,
  StaticPropsValue,
  TriggerStrategy,
} from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient, BulkoRepliesResponse } from '../common/client';
import { replyStatusOptions } from '../common/replies';

const props = {
  status: Property.StaticDropdown({
    displayName: 'Status',
    description: 'Only trigger for replies with this status. Leave empty for all.',
    required: false,
    options: { options: replyStatusOptions },
  }),
};

const polling: Polling<
  AppConnectionValueForAuthProperty<typeof bulkoAuth>,
  StaticPropsValue<typeof props>
> = {
  strategy: DedupeStrategy.TIMEBASED,
  items: async ({ auth, propsValue }) => {
    const queryParams: Record<string, string> = { limit: '100' };
    if (propsValue.status) {
      queryParams['status'] = propsValue.status;
    }
    const response = await bulkoClient.get<BulkoRepliesResponse>({
      apiKey: auth.secret_text,
      path: '/replies',
      queryParams,
    });
    return response.items.map((reply) => ({
      epochMilliSeconds: new Date(reply.received_at).getTime(),
      data: reply,
    }));
  },
};

export const newReply = createTrigger({
  auth: bulkoAuth,
  name: 'new_reply',
  classification: 'READ',
  displayName: 'New Reply',
  description: 'Triggers when a new reply or bounce arrives for one of your campaigns.',
  aiMetadata: {
    description:
      'Fires for each new reply or bounce notice received for your Bulko campaigns, polled periodically. Optionally limited to one reply status such as positive.',
  },
  props,
  type: TriggerStrategy.POLLING,
  sampleData: {
    id: 1,
    campaign_id: 142,
    campaign_name: 'Product update',
    from: 'alex@example.com',
    subject: 'Re: A useful update for your team',
    body: 'Thanks, this looks interesting. Can we talk next week?',
    status: 'positive',
    confidence: 0.94,
    sentiment: 'positive',
    is_bounce: false,
    received_at: '2026-12-05T16:00:00+00:00',
  },
  async test(context) {
    return await pollingHelper.test(polling, context);
  },
  async onEnable(context) {
    await pollingHelper.onEnable(polling, context);
  },
  async onDisable(context) {
    await pollingHelper.onDisable(polling, context);
  },
  async run(context) {
    return await pollingHelper.poll(polling, context);
  },
});
