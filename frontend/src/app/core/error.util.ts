import { HttpErrorResponse } from '@angular/common/http';

export interface Shortage {
  productId: string;
  requested: number;
  available: number;
}

export interface ParsedError {
  status: number;
  message: string;
  /** Field-level messages from a 400 validation error, keyed by field name (e.g. "email"). */
  fieldErrors: Record<string, string>;
  /** Present on a 409 "Insufficient stock" error. */
  shortages: Shortage[];
  /** Product ids the server reported as unknown (400 on order creation). */
  unknownProductIds: string[];
}

interface ApiErrorBody {
  error?: string;
  details?: Array<Record<string, unknown>>;
}

/**
 * Turns whatever the HTTP layer threw into one predictable shape for the UI.
 * The backend always answers errors as `{ error: string, details?: [...] }`.
 */
export function parseError(err: unknown): ParsedError {
  const result: ParsedError = {
    status: 0,
    message: 'Something went wrong. Please try again.',
    fieldErrors: {},
    shortages: [],
    unknownProductIds: [],
  };

  if (!(err instanceof HttpErrorResponse)) return result;

  result.status = err.status;
  if (err.status === 0) {
    result.message = 'Cannot reach the server. Is the backend running?';
    return result;
  }

  const body = (err.error ?? {}) as ApiErrorBody;
  if (typeof body.error === 'string') result.message = body.error;

  for (const d of body.details ?? []) {
    if (typeof d['field'] === 'string' && typeof d['message'] === 'string') {
      const field = d['field'] as string;
      const message = d['message'] as string;
      // Keep only the first message per field; nested paths like "items.productId" stay as-is.
      result.fieldErrors[field] ??= message;
      const unknown = /^Unknown product (.+)$/.exec(message);
      if (unknown) result.unknownProductIds.push(unknown[1]);
    } else if (typeof d['productId'] === 'string') {
      result.shortages.push({
        productId: d['productId'] as string,
        requested: Number(d['requested']),
        available: Number(d['available']),
      });
    }
  }

  return result;
}
