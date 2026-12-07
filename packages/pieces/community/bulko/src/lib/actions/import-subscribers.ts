import { createAction, Property } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient, bulkoUtils } from '../common/client';

type ImportResponse = {
  success: boolean;
  list: {
    id: number;
    name: string;
    added: number;
    invalid: number;
    duplicates: number;
    suppressed: number;
    total: number;
  };
};

export const importSubscribers = createAction({
  name: 'import_subscribers',
  classification: 'WRITE',
  displayName: 'Import Subscribers',
  description: 'Add email addresses to a Bulko subscriber list (up to 10,000 per call).',
  audience: 'both',
  aiMetadata: {
    description:
      'Imports up to 10,000 email addresses into a subscriber list, creating or reusing a list by name, or adding to an existing list by id. Invalid, duplicate and suppressed addresses are skipped and counted in the result. Re-importing the same addresses adds no duplicates, so retries are safe.',
    idempotent: true,
  },
  auth: bulkoAuth,
  props: {
    destination: Property.StaticDropdown({
      displayName: 'List',
      description: 'Create or reuse a list by name, or add to an existing list by its id.',
      required: true,
      defaultValue: 'name',
      options: {
        options: [
          { label: 'Create or reuse a list by name', value: 'name' },
          { label: 'Add to an existing list by ID', value: 'id' },
        ],
      },
    }),
    listName: Property.ShortText({
      displayName: 'List Name',
      description: 'Used when "List" is set to create or reuse by name.',
      required: false,
    }),
    subscriberListId: Property.Number({
      displayName: 'Subscriber List ID',
      description: 'Used when "List" is set to an existing list by ID.',
      required: false,
    }),
    emails: Property.Array({
      displayName: 'Email Addresses',
      description: 'The addresses to import (up to 10,000).',
      required: true,
    }),
  },
  async run(context) {
    const { destination, listName, subscriberListId } = context.propsValue;
    const emails = bulkoUtils.parseEmails({ value: context.propsValue.emails });
    if (emails.length === 0) {
      throw new Error('Add at least one email address.');
    }
    if (emails.length > 10000) {
      throw new Error('You can import up to 10,000 addresses per call.');
    }
    const listTarget = resolveListTarget({ destination, listName, subscriberListId });
    const response = await bulkoClient.post<ImportResponse>({
      apiKey: context.auth.secret_text,
      path: '/subscribers/import',
      body: { emails, ...listTarget },
    });
    return {
      list_id: response.list.id,
      list_name: response.list.name,
      added: response.list.added,
      invalid: response.list.invalid,
      duplicates: response.list.duplicates,
      suppressed: response.list.suppressed,
      total: response.list.total,
    };
  },
});

function resolveListTarget({
  destination,
  listName,
  subscriberListId,
}: {
  destination: string;
  listName?: string;
  subscriberListId?: number;
}): Record<string, string | number> {
  if (destination === 'id') {
    if (!subscriberListId) {
      throw new Error('Enter the Subscriber List ID.');
    }
    return { subscriber_list_id: subscriberListId };
  }
  const name = listName?.trim();
  if (!name) {
    throw new Error('Enter a List Name.');
  }
  return { list_name: name };
}
