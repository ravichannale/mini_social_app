const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');

const signToken = (user) => {
  return jwt.sign(
    { userId: user._id.toString(), username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const publicUser = (user) => ({
  id: user._id.toString(),
  username: user.username,
  email: user.email,
  createdAt: user.createdAt
});

exports.signup = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  const existing = await User.findOne({
    $or: [{ email }, { username }]
  });

  if (existing) {
    const field = existing.email === email ? 'email' : 'username';
    return res.status(409).json({
      success: false,
      message: `An account with this ${field} already exists.`
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ username, email, passwordHash });
  const token = signToken(user);

  return success(res, 201, 'Account created successfully', {
    token,
    user: publicUser(user)
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const token = signToken(user);
  return success(res, 200, 'Logged in successfully', {
    token,
    user: publicUser(user)
  });
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  return success(res, 200, 'Current user', { user: publicUser(user) });
});
