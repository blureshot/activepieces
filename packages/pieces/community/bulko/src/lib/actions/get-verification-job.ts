import { createAction, Property } from '@activepieces/pieces-framework';

import { bulkoAuth } from '../auth';
import { bulkoClient, BulkoVerifyJob } from '../common/client';
import { verificationJobUtils } from './create-verification-job';

export const getVerificationJob = createAction({
  name: 'get_verification_job',
  classification: 'READ',
  displayName: 'Get Email Verification Job',
  description:
    'Get the status and counts of a verification job, and optionally its per-address results.',
  audience: 'both',
  aiMetadata: {
    description:
      'Returns the status, progress and valid/invalid/accept-all/unknown counts of a bulk verification job by id. Enable Include Results to also return one page of per-address results (optionally filtered by status); results are complete only once the job status is completed. Read-only and safe to retry.',
    idempotent: true,
  },
  auth: bulkoAuth,
  props: {
    jobId: Property.ShortText({
      displayName: 'Job ID',
      description:
        'The job id returned by Create Email Verification Job, for example vj_18d77ef3ce87e8bd.',
      required: true,
    }),
    includeResults: Property.Checkbox({
      displayName: 'Include Results',
      description: 'Also return one page of per-address results.',
      required: false,
      defaultValue: false,
    }),
    resultStatus: Property.StaticDropdown({
      displayName: 'Result Status Filter',
      description: 'Only return results with this status. Used when Include Results is on.',
      required: false,
      options: {
        options: [
          { label: 'Valid', value: 'valid' },
          { label: 'Invalid', value: 'invalid' },
          { label: 'Accept All', value: 'accept_all' },
          { label: 'Unknown', value: 'unknown' },
        ],
      },
    }),
    page: Property.Number({
      displayName: 'Results Page',
      description: 'Page number of results, starting at 1.',
      required: false,
      defaultValue: 1,
    }),
    perPage: Property.Number({
      displayName: 'Results Per Page',
      description: 'Number of results per page (1 to 1000).',
      required: false,
      defaultValue: 500,
    }),
  },
  async run(context) {
    const { jobId, includeResults, resultStatus, page, perPage } =
      context.propsValue;
    const id = encodeURIComponent(jobId.trim());
    const jobResponse = await bulkoClient.get<{ success: boolean; job: BulkoVerifyJob }>({
      apiKey: context.auth.secret_text,
      path: `/verify/jobs/${id}`,
    });
    const job = verificationJobUtils.flattenJob({ job: jobResponse.job });
    if (!includeResults) {
      return job;
    }
    const queryParams: Record<string, string> = {
      page: String(page ?? 1),
      per_page: String(perPage ?? 500),
    };
    if (resultStatus) {
      queryParams['status'] = resultStatus;
    }
    const resultsResponse = await bulkoClient.get<{
      total: number;
      items: Array<{
        email: string;
        status: string;
        score: number;
        reason: string;
        flags: string[];
        suggestion: string | null;
      }>;
    }>({
      apiKey: context.auth.secret_text,
      path: `/verify/jobs/${id}/results`,
      queryParams,
    });
    return {
      ...job,
      results_total: resultsResponse.total,
      results: resultsResponse.items,
    };
  },
});
