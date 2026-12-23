const validator = require('validator');

const sanitizeString = (value) => {
  if (typeof value !== 'string') return '';
  return validator.stripLow(value.trim());
};

const validateSignup = (req, res, next) => {
  const username = sanitizeString(req.body.username);
  const email = sanitizeString(req.body.email).toLowerCase();
  const password = req.body.password || '';
  const confirmPassword = req.body.confirmPassword || '';

  const errors = [];

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    errors.push('Username must be 3–20 characters and use only letters, numbers, or underscores.');
  }
  if (!validator.isEmail(email)) {
    errors.push('Enter a valid email address.');
  }
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters.');
  }
  if (password !== confirmPassword) {
    errors.push('Passwords do not match.');
  }

  if (errors.length) {
    return res.status(400).json({ success: false, message: errors[0], errors });
  }

  req.body.username = username;
  req.body.email = email;
  next();
};

const validateLogin = (req, res, next) => {
  const email = sanitizeString(req.body.email).toLowerCase();
  const password = req.body.password || '';

  if (!validator.isEmail(email) || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.'
    });
  }

  req.body.email = email;
  next();
};

const validateComment = (req, res, next) => {
  const text = sanitizeString(req.body.text);
  if (!text) {
    return res.status(400).json({ success: false, message: 'Comment cannot be empty.' });
  }
  if (text.length > 500) {
    return res.status(400).json({ success: false, message: 'Comment cannot exceed 500 characters.' });
  }
  req.body.text = text;
  next();
};

module.exports = { sanitizeString, validateSignup, validateLogin, validateComment };
