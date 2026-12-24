const User = require("../models/User");
const Follow = require("../models/Follow");
const Post = require("../models/Post");
const asyncHandler = require("../utils/asyncHandler");
const { validateUsername } = require("../utils/validateUsername");

// @desc    Search users by username or fullName
// @route   GET /api/users/search?q=
const searchUsers = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim();
  const filter = q
    ? {
        $or: [
          { username: { $regex: q, $options: "i" } },
          { fullName: { $regex: q, $options: "i" } },
        ],
      }
    : {};

  const users = await User.find(filter).select("-password").limit(25);
  const userIds = users.map((u) => u._id);
  const follows = userIds.length
    ? await Follow.find({
        $or: [{ follower: { $in: userIds } }, { following: { $in: userIds } }],
      }).select("follower following")
    : [];

  const followersMap = new Map();
  const followingMap = new Map();
  follows.forEach((f) => {
    const followerId = String(f.follower);
    const followingId = String(f.following);
    if (!followersMap.has(followingId)) followersMap.set(followingId, []);
    followersMap.get(followingId).push(followerId);
    if (!followingMap.has(followerId)) followingMap.set(followerId, []);
    followingMap.get(followerId).push(followingId);
  });

  const enrichedUsers = users.map((u) => {
    const id = String(u._id);
    return {
      ...u.toObject(),
      followers: followersMap.get(id) || [],
      following: followingMap.get(id) || [],
    };
  });

  res.json({ users: enrichedUsers });
});

// @desc    Get user profile by username
// @route   GET /api/users/:username
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username.toLowerCase() }).select("-password");
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  const [postsCount, followersCount, followingCount] = await Promise.all([
    Post.countDocuments({ user: user._id }),
    Follow.countDocuments({ following: user._id }),
    Follow.countDocuments({ follower: user._id }),
  ]);

  res.json({
    user,
    stats: { postsCount, followersCount, followingCount },
  });
});

// @desc    Update current user's profile & settings
// @route   PUT /api/users/me
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  const { fullName, username, bio, website, isPrivate, showActivity, emailNotifications, avatar } =
    req.body;

  if (username && username.toLowerCase() !== user.username) {
    if (!validateUsername(username)) {
      res.status(400);
      throw new Error("Invalid username format");
    }
    const taken = await User.findOne({ username: username.toLowerCase() });
    if (taken) {
      res.status(400);
      throw new Error("Username is already taken");
    }
    user.username = username.toLowerCase().trim();
  }

  if (fullName !== undefined) user.fullName = fullName.trim();
  if (bio !== undefined) user.bio = bio;
  if (website !== undefined) user.website = website.trim();
  if (typeof isPrivate === "boolean") user.isPrivate = isPrivate;
  if (typeof showActivity === "boolean") user.showActivity = showActivity;
  if (typeof emailNotifications === "boolean") user.emailNotifications = emailNotifications;
  if (req.file) user.avatar = `/uploads/${req.file.filename}`;
  else if (avatar) user.avatar = avatar;

  const updated = await user.save();
  res.json({ user: updated });
});

module.exports = { searchUsers, getUserProfile, updateProfile };
