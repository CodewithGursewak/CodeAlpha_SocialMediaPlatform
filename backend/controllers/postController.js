const Post = require("../models/Post");
const Like = require("../models/Like");
const Comment = require("../models/Comment");
const { cloudinary, isCloudinaryConfigured } = require("../config/cloudinary");
const asyncHandler = require("../utils/asyncHandler");

// @desc    Get feed / explore posts
// @route   GET /api/posts
const getPosts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.category && req.query.category !== "all") {
    filter.category = req.query.category;
  }
  if (req.query.userId) {
    filter.user = req.query.userId;
  }

  const posts = await Post.find(filter)
    .populate("user", "username fullName avatar")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const postIds = posts.map((p) => p._id);
  const [likes, comments] = await Promise.all([
    Like.find({ post: { $in: postIds } }).lean(),
    Comment.find({ post: { $in: postIds } })
      .populate("user", "username avatar")
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  const enriched = posts.map((post) => ({
    ...post,
    likes: likes.filter((l) => String(l.post) === String(post._id)).map((l) => l.user),
    comments: comments.filter((c) => String(c.post) === String(post._id)),
  }));

  res.json({ posts: enriched });
});

// @desc    Create a new post
// @route   POST /api/posts
const createPost = asyncHandler(async (req, res) => {
  let imageUrl = req.body.image;

  if (req.file) {
    if (isCloudinaryConfigured()) {
      const result = await cloudinary.uploader.upload(req.file.path, { folder: "connectify/posts" });
      imageUrl = result.secure_url;
    } else {
      imageUrl = `/uploads/${req.file.filename}`;
    }
  }

  if (!imageUrl) {
    res.status(400);
    throw new Error("Post image is required");
  }

  const post = await Post.create({
    user: req.user._id,
    image: imageUrl,
    caption: req.body.caption || "",
    location: req.body.location || "",
    category: req.body.category || "lifestyle",
  });

  await post.populate("user", "username fullName avatar");
  res.status(201).json({ post });
});

// @desc    Delete a post
// @route   DELETE /api/posts/:id
const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }
  if (String(post.user) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Not authorized to delete this post");
  }

  await Promise.all([
    Like.deleteMany({ post: post._id }),
    Comment.deleteMany({ post: post._id }),
    post.deleteOne(),
  ]);

  res.json({ message: "Post deleted" });
});

// @desc    Toggle bookmark on a post
// @route   POST /api/posts/:id/bookmark
const toggleBookmark = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error("Post not found");
  }

  const idx = post.bookmarks.findIndex((id) => String(id) === String(req.user._id));
  const bookmarked = idx === -1;
  if (bookmarked) {
    post.bookmarks.push(req.user._id);
  } else {
    post.bookmarks.splice(idx, 1);
  }
  await post.save();

  res.json({ bookmarked });
});

module.exports = { getPosts, createPost, deletePost, toggleBookmark };
