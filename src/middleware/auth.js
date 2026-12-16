const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.get('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    throw new ApiError(401, 'AUTH_REQUIRED', 'A bearer access token is required');
  }

  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch (error) {
    throw new ApiError(401, 'INVALID_TOKEN', 'The access token is invalid or has expired');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(401, 'INVALID_TOKEN', 'The access token is no longer valid');
  }

  req.user = user;
  next();
});

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'FORBIDDEN', 'You do not have permission for this action'));
    }
    next();
  };
}

module.exports = { authenticate, allowRoles };
