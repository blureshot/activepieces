import { createAction, Property } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import {
  bulkoClient,
  bulkoUtils,
  BulkoVerifyJob,
} from '../common/client';

export const createVerificationJob = createAction({
  name: 'create_verification_job',
  classification: 'WRITE',
  displayName: 'Create Email Verification Job',
  description:
    'Start a bulk email verification job for a list of addresses (up to 100,000).',
  audience: 'both',
  aiMetadata: {
    description:
      'Queues a bulk verification job for up to 100,000 addresses and returns the job with its id. Credits for unique addresses are reserved up front. Use Get Email Verification Job to poll status and fetch results. Each call creates a new job and reserves credits, so retries duplicate.',
    idempotent: false,
  },
  auth: bulkoAuth,
  props: {
    name: Property.ShortText({
      displayName: 'Job Name',
      description: 'A label to find this job later, for example "March leads".',
      required: false,
    }),
    emails: Property.Array({
      displayName: 'Email Addresses',
      description:
        'The addresses to verify. Map a list from a previous step, or add them one by one. Duplicates are removed for free.',
      required: true,
    }),
  },
  async run(context) {
    const emails = bulkoUtils.parseEmails({ value: context.propsValue.emails });
    if (emails.length === 0) {
      throw new Error('Add at least one email address.');
    }
    if (emails.length > 100000) {
      throw new Error('A verification job accepts up to 100,000 addresses.');
    }
    const name = context.propsValue.name?.trim();
    const response = await bulkoClient.post<{ success: boolean; job: BulkoVerifyJob }>({
      apiKey: context.auth.secret_text,
      path: '/verify/jobs',
      body: { emails, ...(name ? { name } : {}) },
    });
    return flattenJob({ job: response.job });
  },
});

function flattenJob({ job }: { job: BulkoVerifyJob }) {
  return {
    id: job.id,
    name: job.name,
    status: job.status,
    created_at: job.created_at,
    finished_at: job.finished_at,
    total_rows: job.total_rows,
    unique_emails: job.unique_emails,
    duplicates: job.duplicates,
    processed: job.processed,
    progress: job.progress,
    valid: job.counts?.valid ?? 0,
    invalid: job.counts?.invalid ?? 0,
    accept_all: job.counts?.accept_all ?? 0,
    unknown: job.counts?.unknown ?? 0,
    disposable: job.counts?.disposable ?? 0,
    role: job.counts?.role ?? 0,
    credits_used: job.credits_used,
    credits_refunded: job.credits_refunded,
    error: job.error,
  };
}

export const verificationJobUtils = { flattenJob };
