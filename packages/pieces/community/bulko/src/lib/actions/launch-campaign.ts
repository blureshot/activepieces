import { createAction, Property } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient, bulkoUtils } from '../common/client';

type LaunchResponse = {
  success: boolean;
  id: number;
  status: string;
  scheduled_at: string | null;
  recipients: number;
  suppressed: number;
  stats_url: string;
};

export const launchCampaign = createAction({
  name: 'launch_campaign',
  classification: 'WRITE',
  displayName: 'Launch Campaign',
  description:
    'Create an email campaign and send it to a list of addresses or a subscriber list.',
  audience: 'both',
  aiMetadata: {
    description:
      'Creates a Bulko campaign and queues it for sending to inline recipients or an imported subscriber list; this sends real email and uses email credits. Requires the permission confirmation to be set. Each call creates a new campaign, so retries send duplicates.',
    idempotent: false,
  },
  auth: bulkoAuth,
  props: {
    name: Property.ShortText({
      displayName: 'Campaign Name',
      description: 'An internal name for the campaign (up to 100 characters).',
      required: true,
    }),
    subject: Property.ShortText({
      displayName: 'Subject',
      description: 'The email subject line (up to 255 characters).',
      required: true,
    }),
    body: Property.LongText({
      displayName: 'Email Body (HTML)',
      description: 'The email content as HTML.',
      required: true,
    }),
    audience: Property.StaticDropdown({
      displayName: 'Audience',
      description: 'Send to a list of addresses or to an imported subscriber list.',
      required: true,
      defaultValue: 'recipients',
      options: {
        options: [
          { label: 'Email addresses', value: 'recipients' },
          { label: 'Subscriber list', value: 'subscriberList' },
        ],
      },
    }),
    recipients: Property.Array({
      displayName: 'Recipients',
      description: 'Used when Audience is "Email addresses".',
      required: false,
    }),
    subscriberListId: Property.Number({
      displayName: 'Subscriber List ID',
      description:
        'Used when Audience is "Subscriber list". The id returned by Import Subscribers.',
      required: false,
    }),
    senderName: Property.ShortText({
      displayName: 'Sender Name',
      description: 'Display name in the From header, for example "Alex from Acme".',
      required: false,
    }),
    replyTo: Property.ShortText({
      displayName: 'Reply-To',
      description: 'Address that receives replies.',
      required: false,
    }),
    scheduledAt: Property.DateTime({
      displayName: 'Schedule For',
      description: 'Send at this time. Leave empty to send immediately.',
      required: false,
    }),
    language: Property.StaticDropdown({
      displayName: 'Language',
      required: false,
      defaultValue: 'en',
      options: {
        options: [
          { label: 'English', value: 'en' },
          { label: 'Russian', value: 'ru' },
        ],
      },
    }),
    enableTracking: Property.Checkbox({
      displayName: 'Track Opens and Clicks',
      required: false,
      defaultValue: true,
    }),
    confirmPermission: Property.Checkbox({
      displayName: 'Confirm Permission to Email',
      description:
        'Tick to confirm these recipients can lawfully receive this email and that the campaign follows the Bulko Acceptable Use Policy (https://bulko.io/en/acceptable-use/). The campaign is not sent unless this is ticked.',
      required: true,
      defaultValue: false,
    }),
  },
  async run(context) {
    const props = context.propsValue;
    if (!props.confirmPermission) {
      throw new Error(
        'Confirm that the recipients may lawfully receive this campaign before launching it.'
      );
    }
    const audienceTarget = resolveAudience({
      audience: props.audience,
      recipients: props.recipients,
      subscriberListId: props.subscriberListId,
    });
    const body: Record<string, unknown> = {
      name: props.name,
      subject: props.subject,
      body: props.body,
      ...audienceTarget,
      language: props.language ?? 'en',
      enable_tracking: props.enableTracking ?? true,
    };
    if (props.senderName?.trim()) {
      body['sender_name'] = props.senderName.trim();
    }
    if (props.replyTo?.trim()) {
      body['reply_to'] = props.replyTo.trim();
    }
    if (props.scheduledAt) {
      body['scheduled_at'] = new Date(props.scheduledAt).toISOString();
    }
    const response = await bulkoClient.post<LaunchResponse>({
      apiKey: context.auth.secret_text,
      path: '/campaigns/launch',
      body,
    });
    return {
      id: response.id,
      status: response.status,
      scheduled_at: response.scheduled_at,
      recipients: response.recipients,
      suppressed: response.suppressed,
      stats_url: response.stats_url,
    };
  },
});

function resolveAudience({
  audience,
  recipients,
  subscriberListId,
}: {
  audience: string;
  recipients?: unknown[];
  subscriberListId?: number;
}): Record<string, unknown> {
  if (audience === 'subscriberList') {
    if (!subscriberListId) {
      throw new Error('Enter the Subscriber List ID.');
    }
    return { subscriber_list_id: subscriberListId };
  }
  const emails = bulkoUtils.parseEmails({ value: recipients });
  if (emails.length === 0) {
    throw new Error('Add at least one recipient.');
  }
  return { recipients: emails };
}
