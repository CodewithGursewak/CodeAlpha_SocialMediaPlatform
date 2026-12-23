const express = require("express");
const { searchUsers, getUserProfile, updateProfile } = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

router.get("/search", protect, searchUsers);
router.put("/me", protect, upload.single("avatar"), updateProfile);
router.get("/:username", protect, getUserProfile);

module.exports = router;
