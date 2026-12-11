const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const validateRequest = (validator) => (req, res, next) => {
  try {
    validator(req);
    next();
  } catch (error) {
    next(error);
  }
};

const requireObject = (value, label) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw httpError(400, `${label} must be an object.`);
  }
};

module.exports = { httpError, requireObject, validateRequest };
