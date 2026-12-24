const User = require("../models/User");
const Follow = require("../models/Follow");
const generateToken = require("../utils/generateToken");
const asyncHandler = require("../utils/asyncHandler");

// @desc    Register a new user
// @route   POST /api/auth/register
const registerUser = asyncHandler(async (req, res) => {
  const { fullName, username, email, password, avatar } = req.body;

  const existingUser = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
  });

  if (existingUser) {
    res.status(400);
    throw new Error("User with that email or username already exists");
  }

  const user = await User.create({
    fullName: fullName.trim(),
    username: username.toLowerCase().trim(),
    email: email.toLowerCase().trim(),
    password,
    avatar: req.file ? `/uploads/${req.file.filename}` : avatar || "/uploads/default-profile.png",
  });

  res.status(201).json({
    token: generateToken(user._id),
    user: {
      id: user._id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      bio: user.bio,
      website: user.website,
    },
  });
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
const loginUser = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    res.status(400);
    throw new Error("Please provide username/email and password");
  }

  const normalized = identifier.toLowerCase().trim();
  const user = await User.findOne({
    $or: [{ email: normalized }, { username: normalized }],
  }).select("+password");

  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error("Invalid credentials");
  }

  res.json({
    token: generateToken(user._id),
    user: {
      id: user._id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      bio: user.bio,
      website: user.website,
    },
  });
});

// @desc    Get current logged in user
// @route   GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const [followers, following] = await Promise.all([
    Follow.find({ following: req.user._id }).select("follower"),
    Follow.find({ follower: req.user._id }).select("following"),
  ]);

  res.json({
    user: {
      ...req.user.toObject(),
      followers: followers.map((f) => String(f.follower)),
      following: following.map((f) => String(f.following)),
    },
  });
});

// @desc    Request password reset code
// @route   POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { identifier } = req.body;
  if (!identifier) {
    res.status(400);
    throw new Error("Please enter your username or email");
  }

  const normalized = identifier.toLowerCase().trim();
  const user = await User.findOne({
    $or: [{ email: normalized }, { username: normalized }],
  });

  if (!user) {
    res.status(404);
    throw new Error("No account found with that username or email");
  }

  const resetCode = String(Math.floor(100000 + Math.random() * 900000));
  user.resetPasswordToken = resetCode;
  user.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  res.json({
    message: "Password reset code generated",
    resetCode: process.env.NODE_ENV === "production" ? undefined : resetCode,
  });
});

// @desc    Reset password with code
// @route   POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { identifier, code, newPassword } = req.body;

  if (!identifier || !code || !newPassword) {
    res.status(400);
    throw new Error("All fields are required");
  }

  if (newPassword.length < 6) {
    res.status(400);
    throw new Error("New password must be at least 6 characters");
  }

  const normalized = identifier.toLowerCase().trim();
  const user = await User.findOne({
    $or: [{ email: normalized }, { username: normalized }],
    resetPasswordToken: String(code).trim(),
    resetPasswordExpire: { $gt: Date.now() },
  }).select("+password +resetPasswordToken +resetPasswordExpire");

  if (!user) {
    res.status(400);
    throw new Error("Invalid or expired reset code");
  }

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  res.json({ message: "Password updated successfully. You can now log in." });
});

module.exports = { registerUser, loginUser, getMe, forgotPassword, resetPassword };
