import { createAction, Property } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient, BulkoRepliesResponse } from '../common/client';
import { replyStatusOptions } from '../common/replies';

export const listReplies = createAction({
  name: 'list_replies',
  classification: 'SEARCH',
  displayName: 'Get Replies',
  description: 'List replies and bounces received for your campaigns.',
  audience: 'both',
  aiMetadata: {
    description:
      'Lists replies and bounce notices received for your Bulko campaigns, each with sender, subject, body, reply classification (positive, negative, manual review, bounce and so on) and sentiment. Optionally filter by status and page with limit and offset. Read-only and safe to retry.',
    idempotent: true,
  },
  auth: bulkoAuth,
  props: {
    status: Property.StaticDropdown({
      displayName: 'Status',
      description: 'Only return replies with this status. Leave empty for all.',
      required: false,
      options: { options: replyStatusOptions },
    }),
    limit: Property.Number({
      displayName: 'Limit',
      description: 'Maximum number of replies to return (1 to 100).',
      required: false,
      defaultValue: 50,
    }),
    offset: Property.Number({
      displayName: 'Offset',
      description: 'Number of replies to skip.',
      required: false,
      defaultValue: 0,
    }),
  },
  async run(context) {
    const { status, limit, offset } = context.propsValue;
    const queryParams: Record<string, string> = {
      limit: String(Math.min(Math.max(limit ?? 50, 1), 100)),
      offset: String(Math.max(offset ?? 0, 0)),
    };
    if (status) {
      queryParams['status'] = status;
    }
    const response = await bulkoClient.get<BulkoRepliesResponse>({
      apiKey: context.auth.secret_text,
      path: '/replies',
      queryParams,
    });
    return response.items;
  },
});
