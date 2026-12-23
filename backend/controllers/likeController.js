const Like = require("../models/Like");
const Post = require("../models/Post");
const Notification = require("../models/Notification");
const asyncHandler = require("../utils/asyncHandler");

// @desc    Toggle like on a post
// @route   POST /api/posts/:postId/like
const toggleLike = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.postId);
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }

  const existing = await Like.findOne({ post: post._id, user: req.user._id });
  let liked = false;

  if (existing) {
    await existing.deleteOne();
  } else {
    await Like.create({ post: post._id, user: req.user._id });
    liked = true;

    if (String(post.user) !== String(req.user._id)) {
      await Notification.create({
        recipient: post.user,
        actor: req.user._id,
        type: "like",
        post: post._id,
        text: "liked your photo.",
      });
    }
  }

  const likesCount = await Like.countDocuments({ post: post._id });
  res.json({ liked, likesCount });
});

module.exports = { toggleLike };
