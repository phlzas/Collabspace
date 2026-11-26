import type { ApiEnvelope, ApiFieldError } from "@/types/api";

/** Typed failure for any non-success API envelope or transport problem. */
export class ApiError extends Error {
  readonly name = "ApiError";

  constructor(
    readonly status: number,
    message: string,
    readonly errors: readonly ApiFieldError[] = [],
    cause?: unknown,
  ) {
    super(message, cause === undefined ? undefined : { cause });
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  static fromEnvelope(status: number, envelope: ApiEnvelope<unknown>): ApiError {
    return new ApiError(
      status,
      envelope.message || "Request failed",
      envelope.errors ?? [],
    );
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isValidation(): boolean {
    return this.status === 422;
  }
}
