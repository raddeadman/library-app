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
