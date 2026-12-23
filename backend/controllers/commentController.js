const Comment = require("../models/Comment");
const Post = require("../models/Post");
const Notification = require("../models/Notification");
const asyncHandler = require("../utils/asyncHandler");

// @desc    Add comment to a post
// @route   POST /api/posts/:postId/comments
const addComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.postId);
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }

  const text = String(req.body.text || "").trim();
  if (!text) {
    res.status(400);
    throw new Error("Comment text is required");
  }

  const comment = await Comment.create({
    post: post._id,
    user: req.user._id,
    text,
  });
  await comment.populate("user", "username avatar");

  if (String(post.user) !== String(req.user._id)) {
    await Notification.create({
      recipient: post.user,
      actor: req.user._id,
      type: "comment",
      post: post._id,
      text: `commented: "${text.slice(0, 80)}"`,
    });
  }

  res.status(201).json({ comment });
});

// @desc    Delete a comment
// @route   DELETE /api/posts/:postId/comments/:commentId
const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) {
    res.status(404);
    throw new Error("Comment not found");
  }

  const post = await Post.findById(comment.post);
  const isOwner = String(comment.user) === String(req.user._id);
  const isPostAuthor = post && String(post.user) === String(req.user._id);

  if (!isOwner && !isPostAuthor) {
    res.status(403);
    throw new Error("Not authorized to delete this comment");
  }

  await comment.deleteOne();
  res.json({ message: "Comment deleted" });
});

module.exports = { addComment, deleteComment };
