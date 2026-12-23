const { validateUsername } = require("../utils/validateUsername");

const validateRegisterInput = (req, res, next) => {
  const { fullName, username, email, password } = req.body;

  if (!fullName || fullName.trim().length < 2) {
    res.status(400);
    return next(new Error("Full name must be at least 2 characters"));
  }

  if (!validateUsername(username)) {
    res.status(400);
    return next(
      new Error("Username must be 3-24 characters using only letters, numbers, dots, and underscores")
    );
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400);
    return next(new Error("Please provide a valid email address"));
  }

  if (!password || password.length < 6) {
    res.status(400);
    return next(new Error("Password must be at least 6 characters"));
  }

  next();
};

module.exports = { validateRegisterInput };
