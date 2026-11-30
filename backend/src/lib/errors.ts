export interface FieldIssue {
  /** Path of the offending field, e.g. ['guests', 0, 'dateOfBirth']. */
  path: (string | number)[];
  message: string;
}

/** Base class for errors that map cleanly to an HTTP response. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: FieldIssue[],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(details: FieldIssue[], message = 'Request validation failed') {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(404, 'NOT_FOUND', `${resource} "${id}" was not found`);
  }
}

/** The request is valid but conflicts with current state (sold out, mission closed...). */
export class ConflictError extends AppError {
  constructor(code: string, message: string) {
    super(409, code, message);
  }
}

/** The request is well-formed but violates a business rule (underage guest, too many guests...). */
export class BusinessRuleError extends AppError {
  constructor(code: string, message: string, details?: FieldIssue[]) {
    super(422, code, message, details);
  }
}
