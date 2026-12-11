const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { httpError } = require("../middleware/validateRequest");

const createToken = (user) =>
  jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "1h" });

const register = async (req, res) => {
  const { name, email, password } = req.body;
  const existing = await User.findOne({ email: email.trim().toLowerCase() });
  if (existing) {
    throw httpError(409, "An account with that email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, password: passwordHash });
  res.status(201).json({
    user: { id: user.id, name: user.name, email: user.email },
    token: createToken(user),
  });
};

const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  const valid = user && (await bcrypt.compare(password, user.password));
  if (!valid) {
    throw httpError(401, "Email or password is incorrect.");
  }

  res.json({
    user: { id: user.id, name: user.name, email: user.email },
    token: createToken(user),
  });
};

module.exports = { login, register };
