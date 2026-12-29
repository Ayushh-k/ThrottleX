const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const notificationService = require('../services/notificationService');

exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const forceSync = req.query.sync === 'true';
    await notificationService.syncDueAlerts({ force: forceSync });

    const result = await notificationService.getUserNotifications(userId, {
      page: req.query.page,
      limit: req.query.limit,
      unreadOnly: req.query.unreadOnly === 'true'
    });

    return res.json(result);
  } catch (err) {
    console.error('getNotifications error:', err);
    return res.status(500).json({ message: 'Error retrieving notifications.' });
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const unreadCount = await Notification.countDocuments({
      recipientUserId: userId,
      isArchived: false,
      isRead: false
    });

    return res.json({ unreadCount });
  } catch (err) {
    console.error('getUnreadCount error:', err);
    return res.status(500).json({ message: 'Error retrieving unread count.' });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid notification ID.' });
    }

    const updated = await Notification.findOneAndUpdate(
      { _id: id, recipientUserId: userId, isArchived: false },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({
      recipientUserId: userId,
      isArchived: false,
      isRead: false
    });

    return res.json({ message: 'Notification marked as read.', notification: updated, unreadCount });
  } catch (err) {
    console.error('markAsRead error:', err);
    return res.status(500).json({ message: 'Error updating notification.' });
  }
};

exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user?._id;
    await Notification.updateMany(
      { recipientUserId: userId, isArchived: false, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    return res.json({ message: 'All notifications marked as read.', unreadCount: 0 });
  } catch (err) {
    console.error('markAllAsRead error:', err);
    return res.status(500).json({ message: 'Error marking notifications.' });
  }
};

exports.dismissNotification = async (req, res) => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid notification ID.' });
    }

    const now = new Date();
    const updated = await Notification.findOneAndUpdate(
      { _id: id, recipientUserId: userId },
      { $set: { isArchived: true, archivedAt: now, isRead: true, readAt: now } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({
      recipientUserId: userId,
      isArchived: false,
      isRead: false
    });

    return res.json({ message: 'Notification dismissed.', unreadCount });
  } catch (err) {
    console.error('dismissNotification error:', err);
    return res.status(500).json({ message: 'Error dismissing notification.' });
  }
};

exports.clearAllNotifications = async (req, res) => {
  try {
    const userId = req.user?._id;
    const now = new Date();
    const result = await Notification.updateMany(
      { recipientUserId: userId, isArchived: false },
      { $set: { isArchived: true, archivedAt: now, isRead: true, readAt: now } }
    );
    return res.json({
      message: 'All notifications cleared.',
      clearedCount: result.modifiedCount || 0,
      unreadCount: 0
    });
  } catch (err) {
    console.error('clearAllNotifications error:', err);
    return res.status(500).json({ message: 'Error clearing notifications.' });
  }
};
