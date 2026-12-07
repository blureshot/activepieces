import {
  HttpMethod,
  QueryParams,
  httpClient,
} from '@activepieces/pieces-common';

async function bulkoRequest<TResponse>({
  method,
  path,
  apiKey,
  body,
  queryParams,
}: BulkoRequestOptions): Promise<TResponse> {
  try {
    const response = await httpClient.sendRequest<TResponse>({
      method,
      url: `${BULKO_API_BASE_URL}${path}`,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body,
      queryParams,
    });
    return response.body;
  } catch (error) {
    const apiError = error as {
      response?: { body?: BulkoErrorBody; status?: number };
    };
    const status = apiError.response?.status;
    const message =
      apiError.response?.body?.error?.message ??
      `Bulko API request failed${status ? ` (${status})` : ''}`;
    throw new Error(message);
  }
}

function parseEmails({ value }: { value: unknown[] | undefined }): string[] {
  return (value ?? [])
    .flatMap((entry) => String(entry).split(/[\n,;]+/))
    .map((email) => email.trim())
    .filter((email) => email.length > 0);
}

export const bulkoClient = {
  get: <TResponse>({
    apiKey,
    path,
    queryParams,
  }: {
    apiKey: string;
    path: string;
    queryParams?: QueryParams;
  }) =>
    bulkoRequest<TResponse>({
      method: HttpMethod.GET,
      path,
      apiKey,
      queryParams,
    }),
  post: <TResponse>({
    apiKey,
    path,
    body,
  }: {
    apiKey: string;
    path: string;
    body: unknown;
  }) => bulkoRequest<TResponse>({ method: HttpMethod.POST, path, apiKey, body }),
};

export const bulkoUtils = { parseEmails };

const BULKO_API_BASE_URL = 'https://bulko.io/api/v1';

type BulkoRequestOptions = {
  method: HttpMethod;
  path: string;
  apiKey: string;
  body?: unknown;
  queryParams?: QueryParams;
};

type BulkoErrorBody = {
  error?: { code?: string; message?: string };
};

export type BulkoBalanceResponse = {
  success: boolean;
  balance: {
    email_credits: number;
    verify_credits?: number;
    ai_credits: number;
    unlimited: boolean;
    total_emails_sent: number;
  };
};

export type BulkoReply = {
  id: number;
  campaign_id: number | null;
  campaign_name: string | null;
  from: string;
  subject: string;
  body: string;
  status: string;
  confidence: number | null;
  sentiment: string | null;
  is_bounce: boolean;
  received_at: string;
};

export type BulkoRepliesResponse = {
  success: boolean;
  total: number;
  limit: number;
  offset: number;
  items: BulkoReply[];
};

export type BulkoVerifyResult = {
  email: string;
  status: string;
  score: number;
  reason: string;
  flags: string[];
  suggestion: string | null;
  mx: string | null;
  free: boolean;
  role: boolean;
  disposable: boolean;
};

export type BulkoVerifyResponse = {
  success: boolean;
  result: BulkoVerifyResult;
  credits_left: number;
};

export type BulkoVerifyJob = {
  id: string;
  name: string;
  status: string;
  source: string;
  created_at: string;
  finished_at: string | null;
  total_rows: number;
  unique_emails: number;
  duplicates: number;
  processed: number;
  progress: number;
  counts: {
    valid: number;
    invalid: number;
    accept_all: number;
    unknown: number;
    disposable: number;
    role: number;
  };
  credits_used: number;
  credits_refunded: number;
  error: string | null;
};
