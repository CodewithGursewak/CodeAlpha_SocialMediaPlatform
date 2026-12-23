const Follow = require("../models/Follow");
const User = require("../models/User");
const Notification = require("../models/Notification");
const asyncHandler = require("../utils/asyncHandler");

// @desc    Follow or unfollow a user
// @route   POST /api/users/:userId/follow
const toggleFollow = asyncHandler(async (req, res) => {
  const targetId = req.params.userId;
  if (String(targetId) === String(req.user._id)) {
    res.status(400);
    throw new Error("You cannot follow yourself");
  }

  const targetUser = await User.findById(targetId);
  if (!targetUser) {
    res.status(404);
    throw new Error("User not found");
  }

  const existing = await Follow.findOne({ follower: req.user._id, following: targetId });
  let following = false;

  if (existing) {
    await existing.deleteOne();
  } else {
    await Follow.create({ follower: req.user._id, following: targetId });
    following = true;

    await Notification.create({
      recipient: targetId,
      actor: req.user._id,
      type: "follow",
      text: "started following you.",
    });
  }

  const followersCount = await Follow.countDocuments({ following: targetId });
  res.json({ following, followersCount });
});

// @desc    Get followers & following lists
// @route   GET /api/users/:userId/follows
const getFollows = asyncHandler(async (req, res) => {
  const [followers, following] = await Promise.all([
    Follow.find({ following: req.params.userId }).populate("follower", "username fullName avatar"),
    Follow.find({ follower: req.params.userId }).populate("following", "username fullName avatar"),
  ]);

  res.json({
    followers: followers.map((f) => f.follower),
    following: following.map((f) => f.following),
  });
});

module.exports = { toggleFollow, getFollows };
