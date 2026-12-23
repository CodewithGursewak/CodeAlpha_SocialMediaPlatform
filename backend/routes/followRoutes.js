const express = require("express");
const { toggleFollow, getFollows } = require("../controllers/followController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/:userId/follow", protect, toggleFollow);
router.get("/:userId/follows", protect, getFollows);

module.exports = router;
