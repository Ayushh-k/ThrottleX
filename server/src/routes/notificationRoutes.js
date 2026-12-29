const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, notificationController.getNotifications);
router.get('/unread-count', authenticate, notificationController.getUnreadCount);
router.patch('/mark-all-read', authenticate, notificationController.markAllAsRead);
router.patch('/clear-all', authenticate, notificationController.clearAllNotifications);
router.delete('/clear-all', authenticate, notificationController.clearAllNotifications);
router.patch('/:id/read', authenticate, notificationController.markAsRead);
router.patch('/:id/dismiss', authenticate, notificationController.dismissNotification);
router.delete('/:id', authenticate, notificationController.dismissNotification);

module.exports = router;
