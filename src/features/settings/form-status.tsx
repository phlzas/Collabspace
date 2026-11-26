export interface FormStatusProps {
  readonly error: string | null;
  readonly success: string | null;
}

export function FormStatus({ error, success }: FormStatusProps) {
  return (
    <>
      {error === null ? null : (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {success === null ? null : (
        <p className="form-success" role="status">
          {success}
        </p>
      )}
    </>
  );
}
