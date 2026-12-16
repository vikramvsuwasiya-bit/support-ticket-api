const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', 'Route not found'));
}

function errorHandler(error, req, res, next) { // eslint-disable-line no-unused-vars
  if (error.name === 'CastError') {
    error = new ApiError(404, 'NOT_FOUND', 'Resource not found');
  }

  if (error.code === 11000) {
    error = new ApiError(409, 'DUPLICATE_EMAIL', 'An account with this email already exists');
  }

  if (error.name === 'ValidationError') {
    error = new ApiError(422, 'VALIDATION_ERROR', error.message);
  }

  const status = error.statusCode || 500;
  const code = error.code || 'INTERNAL_ERROR';
  const message = status === 500 ? 'Something went wrong' : error.message;

  if (status === 500) {
    console.error(error);
  }
  res.status(status).json({ error: { code, message } });
}

module.exports = { notFound, errorHandler };
