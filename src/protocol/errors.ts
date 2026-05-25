export class HarnessError extends Error {
  readonly code: string;
  readonly details?: Record<string, unknown>;

  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "HarnessError";
    this.code = code;
    this.details = details;
  }
}

export function toHarnessError(error: unknown, code = "HARNESS_ERROR"): HarnessError {
  if (error instanceof HarnessError) return error;
  if (error instanceof Error) return new HarnessError(code, error.message);
  return new HarnessError(code, String(error));
}
