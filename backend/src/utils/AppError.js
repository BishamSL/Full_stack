// Error with an HTTP status, thrown by services/middleware and rendered by errorHandler.
export default class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}
