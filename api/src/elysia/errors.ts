export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public error: string,
  ) {
    super(message);
  }
}

export class UnauthorizedError extends HttpError {
  constructor(message = 'Unauthorized') {
    super(401, message, 'Unauthorized');
  }
}

export class ForbiddenError extends HttpError {
  constructor(message = 'Forbidden') {
    super(403, message, 'Forbidden');
  }
}

export class ResourceNotFoundError extends HttpError {
  constructor(message = 'Not Found') {
    super(404, message, 'Not Found');
  }
}

export class BadRequestError extends HttpError {
  constructor(message: string) {
    super(400, message, 'Bad Request');
  }
}
