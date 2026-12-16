const ApiError = require('../utils/ApiError');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireText(value, field, min, max) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
    throw new ApiError(422, 'VALIDATION_ERROR', `${field} must be between ${min} and ${max} characters`);
  }
}

function validateRegistration(req, res, next) {
  try {
    requireText(req.body.name, 'name', 2, 80);
    if (typeof req.body.email !== 'string' || !emailPattern.test(req.body.email.trim())) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'email must be a valid email address');
    }
    requireText(req.body.password, 'password', 8, 72);
    next();
  } catch (error) { next(error); }
}

function validateLogin(req, res, next) {
  try {
    if (typeof req.body.email !== 'string' || !emailPattern.test(req.body.email.trim())) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'email must be a valid email address');
    }
    if (typeof req.body.password !== 'string' || !req.body.password) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'password is required');
    }
    next();
  } catch (error) { next(error); }
}

function validateTicket(req, res, next) {
  try {
    requireText(req.body.title, 'title', 3, 120);
    requireText(req.body.description, 'description', 10, 2000);
    next();
  } catch (error) { next(error); }
}

function validateStatus(req, res, next) {
  const allowed = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];
  if (!allowed.includes(req.body.status)) {
    return next(new ApiError(422, 'VALIDATION_ERROR', 'status must be OPEN, IN_PROGRESS, or RESOLVED'));
  }
  next();
}

module.exports = { validateRegistration, validateLogin, validateTicket, validateStatus };
