const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipientUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    notificationType: {
      type: String,
      enum: [
        'rental_created',
        'return_today',
        'rental_overdue',
        'rental_returned',
        'payment_received',
        'settlement_pending',
        'settlement_completed',
        'service_due',
        'service_overdue',
        'maintenance_completed',
        'insurance_due',
        'system'
      ],
      default: 'system',
      index: true
    },
    // Backward-compatible category used by existing UI icon/grouping logic
    type: {
      type: String,
      enum: [
        'rental_due',
        'payment_pending',
        'service_due',
        'insurance_due',
        'settlement_due',
        'system'
      ],
      default: 'system'
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'urgent'],
      default: 'info'
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    entityType: {
      type: String,
      enum: ['Rental', 'Payment', 'Settlement', 'Bike', 'Maintenance', 'System'],
      default: 'System'
    },
    entityId: { type: String, default: '', index: true },
    link: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
    isArchived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
    dedupeKey: { type: String, required: true, trim: true }
  },
  {
    timestamps: true
  }
);

// Guarantees zero duplicate notifications per user even under concurrent requests
// partialFilterExpression ensures any legacy pre-migration docs without recipientUserId/dedupeKey won't block index creation
notificationSchema.index(
  { recipientUserId: 1, dedupeKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      recipientUserId: { $exists: true },
      dedupeKey: { $type: 'string' }
    }
  }
);

// Efficient per-user feed & unread badge queries
notificationSchema.index({ recipientUserId: 1, isArchived: 1, createdAt: -1 });
notificationSchema.index({ recipientUserId: 1, isArchived: 1, isRead: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
