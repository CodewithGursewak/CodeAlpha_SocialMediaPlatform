const express = require("express");
const { getPosts, createPost, deletePost, toggleBookmark } = require("../controllers/postController");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

router.get("/", protect, getPosts);
router.post("/", protect, upload.single("image"), createPost);
router.delete("/:id", protect, deletePost);
router.post("/:id/bookmark", protect, toggleBookmark);

module.exports = router;
