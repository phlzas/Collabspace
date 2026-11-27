import { z } from "zod";
import type { ApiEnvelope, ApiFieldError } from "@/types/api";
import { ApiError } from "./errors";

const fieldErrorSchema = z.object({
  field: z.string(),
  message: z.string(),
});

const objectMapErrorsSchema = z
  .record(z.string(), z.array(z.string()))
  .transform((map): ApiFieldError[] =>
    Object.entries(map).flatMap(([field, messages]) =>
      messages.map((message) => ({ field, message })),
    ),
  );

const errorsSchema = z.union([z.array(fieldErrorSchema), objectMapErrorsSchema]);

const envelopeShape = {
  success: z.boolean(),
  message: z.string().default(""),
  data: z.unknown().optional(),
  errors: errorsSchema.optional(),
} as const;

/**
 * Parse an untrusted wire value into a typed envelope. Pass a Zod schema for
 * `data` when the shape is known; otherwise the payload is kept as unknown and
 * the caller owns its narrowing.
 */
export function parseEnvelope<T>(
  value: unknown,
  dataSchema: z.ZodType<T> = z.custom<T>(),
): ApiEnvelope<T> {
  const parsed = z.object(envelopeShape).safeParse(value);
  if (!parsed.success) {
    throw new ApiError(0, "Malformed API response", [
      { field: "response", message: "Expected an API envelope" },
    ]);
  }

  const dataResult = dataSchema.safeParse(parsed.data.data ?? null);
  if (!dataResult.success) {
    throw new ApiError(0, "Malformed API response data", [
      { field: "data", message: "Response data did not match the expected shape" },
    ]);
  }

  const errors: readonly ApiFieldError[] | undefined = parsed.data.errors;
  return {
    success: parsed.data.success,
    message: parsed.data.message,
    data: dataResult.data,
    ...(errors === undefined ? {} : { errors }),
  };
}

export function isApiEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  return z.object(envelopeShape).safeParse(value).success;
}

/** Unwrap a successful envelope, or throw a typed ApiError carrying its details. */
export function unwrapEnvelope<T>(envelope: ApiEnvelope<T>): T {
  if (!envelope.success) {
    throw new ApiError(0, envelope.message || "Request failed", envelope.errors ?? []);
  }
  return envelope.data;
}
