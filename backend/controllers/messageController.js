const Message = require("../models/Message");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

// @desc    Get messages between current user and another user
// @route   GET /api/messages/:userId
const getConversation = asyncHandler(async (req, res) => {
  const peerId = req.params.userId;

  const messages = await Message.find({
    $or: [
      { sender: req.user._id, recipient: peerId },
      { sender: peerId, recipient: req.user._id },
    ],
  }).sort({ createdAt: 1 });

  await Message.updateMany(
    { sender: peerId, recipient: req.user._id, read: false },
    { read: true }
  );

  res.json({ messages });
});

// @desc    Send a direct message
// @route   POST /api/messages/:userId
const sendMessage = asyncHandler(async (req, res) => {
  const recipient = await User.findById(req.params.userId);
  if (!recipient) {
    res.status(404);
    throw new Error("Recipient not found");
  }

  const text = String(req.body.text || "").trim();
  if (!text) {
    res.status(400);
    throw new Error("Message text is required");
  }

  const message = await Message.create({
    sender: req.user._id,
    recipient: recipient._id,
    text,
  });

  res.status(201).json({ message });
});

module.exports = { getConversation, sendMessage };
