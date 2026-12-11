const jwt = require("jsonwebtoken");
const { httpError } = require("./validateRequest");

const requireAuth = (req, res, next) => {
  const authorization = req.get("authorization");
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return next(httpError(401, "A bearer token is required."));
  }

  try {
    const payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
    if (typeof payload.sub !== "string") {
      throw new Error("Token subject is invalid.");
    }
    req.user = { id: payload.sub };
    return next();
  } catch {
    return next(httpError(401, "The bearer token is invalid or expired."));
  }
};

module.exports = requireAuth;
