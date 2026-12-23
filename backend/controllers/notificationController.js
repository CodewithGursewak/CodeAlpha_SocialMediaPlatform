const Notification = require("../models/Notification");
const asyncHandler = require("../utils/asyncHandler");

// @desc    Get notifications for current user
// @route   GET /api/notifications
const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ recipient: req.user._id })
    .populate("actor", "username fullName avatar")
    .populate("post", "image")
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({ notifications });
});

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read
const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, unread: true }, { unread: false });
  res.json({ message: "All notifications marked as read" });
});

module.exports = { getNotifications, markAllRead };
