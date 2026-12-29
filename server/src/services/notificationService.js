const mongoose = require('mongoose');
const Rental = require('../models/Rental');
const Bike = require('../models/Bike');
const User = require('../models/User');
const Notification = require('../models/Notification');
const settlementService = require('./settlementService');

const BUSINESS_TZ = 'Asia/Kolkata';

/** Returns YYYY-MM-DD for a Date in Asia/Kolkata timezone */
function getISTDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

/** Exact UTC timestamps representing IST start & end of the given date */
function getISTDayBounds(date = new Date()) {
  const key = getISTDateKey(date);
  const start = new Date(`${key}T00:00:00.000+05:30`);
  const end = new Date(`${key}T23:59:59.999+05:30`);
  return { key, start, end };
}

function formatISTDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-IN', {
    timeZone: BUSINESS_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function formatINR(n) {
  return `₹${Math.round(Number(n || 0)).toLocaleString('en-IN')}`;
}

class NotificationService {
  constructor() {
    this._lastDueSyncAt = 0;
    this._syncPromise = null;
  }

  /** Fetch all active User accounts (owner + active partners) */
  async getActiveRecipients() {
    const users = await User.find().select('_id name email role partnerId').populate('partnerId', 'status name').lean();
    return users.filter((u) => u.role === 'owner' || !u.partnerId || u.partnerId.status !== 'inactive');
  }

  /** Resolve User ID for a specific Partner document (if linked) */
  async getUserForPartner(partnerDoc) {
    if (!partnerDoc) return null;
    if (partnerDoc.userId) {
      const byId = await User.findById(partnerDoc.userId).select('_id role partnerId').lean();
      if (byId) return byId;
    }
    if (partnerDoc.email) {
      const byEmail = await User.findOne({ email: String(partnerDoc.email).toLowerCase() })
        .select('_id role partnerId')
        .lean();
      if (byEmail) return byEmail;
    }
    return User.findOne({ partnerId: partnerDoc._id }).select('_id role partnerId').lean();
  }

  /**
   * Atomically insert a notification for each recipient using $setOnInsert.
   * Safe under concurrent requests AND never resurrects an archived/read notification.
   */
  async emitToUsers(userIds, payload) {
    if (!Array.isArray(userIds) || userIds.length === 0) return;
    const uniqueIds = [...new Set(userIds.filter(Boolean).map((id) => String(id)))];
    if (uniqueIds.length === 0) return;

    const ops = uniqueIds.map((uid) => ({
      updateOne: {
        filter: {
          recipientUserId: new mongoose.Types.ObjectId(uid),
          dedupeKey: payload.dedupeKey
        },
        update: {
          $setOnInsert: {
            recipientUserId: new mongoose.Types.ObjectId(uid),
            notificationType: payload.notificationType || 'system',
            type: payload.type || 'system',
            severity: payload.severity || 'info',
            title: payload.title,
            message: payload.message,
            entityType: payload.entityType || 'System',
            entityId: payload.entityId ? String(payload.entityId) : '',
            link: payload.link || '',
            metadata: payload.metadata || {},
            isRead: false,
            readAt: null,
            isArchived: false,
            archivedAt: null,
            dedupeKey: payload.dedupeKey
          }
        },
        upsert: true
      }
    }));

    try {
      await Notification.bulkWrite(ops, { ordered: false });
    } catch (err) {
      // Ignore benign duplicate-key races (11000) under parallel serverless invocations
      if (err?.code !== 11000) {
        console.error('Notification bulkWrite error:', err?.message || err);
      }
    }
  }

  async emitToAllActive(payload) {
    const users = await this.getActiveRecipients();
    await this.emitToUsers(
      users.map((u) => u._id),
      payload
    );
  }

  /* ── BUSINESS EVENT TRIGGERS ───────────────────────────────────────────── */

  async notifyRentalCreated({ rental, customer, bike, actorUserName = '' }) {
    if (!rental?._id) return;
    const bikeName = bike?.name || 'Bike';
    const custName = customer?.name || 'Customer';
    await this.emitToAllActive({
      dedupeKey: `rental_created:${rental._id}`,
      notificationType: 'rental_created',
      type: 'rental_due',
      severity: 'info',
      title: `New Rental #${rental.rentalNumber}`,
      message: `${bikeName} booked by ${custName} · Total ${formatINR(rental.totalAmount)}${actorUserName ? ` · Created by ${actorUserName}` : ''}`,
      entityType: 'Rental',
      entityId: String(rental._id),
      link: `/rentals/${rental._id}`,
      metadata: {
        rentalNumber: rental.rentalNumber,
        bikeName,
        customerName: custName,
        amount: rental.totalAmount,
        rentalType: rental.rentalType,
        expectedEndDate: rental.expectedEndDate
      }
    });
  }

  async notifyRentalReturned({ rental, bike, customer }) {
    if (!rental?._id) return;
    const bikeName = bike?.name || rental.bike?.name || 'Bike';
    const custName = customer?.name || rental.customer?.name || 'Customer';

    // Resolve any pending overdue / return_today notifications for this rental
    await Notification.updateMany(
      {
        entityType: 'Rental',
        entityId: String(rental._id),
        notificationType: { $in: ['rental_overdue', 'return_today'] },
        isRead: false
      },
      { $set: { isRead: true, readAt: new Date() } }
    );

    await this.emitToAllActive({
      dedupeKey: `rental_returned:${rental._id}`,
      notificationType: 'rental_returned',
      type: 'rental_due',
      severity: 'info',
      title: `Rental Returned #${rental.rentalNumber}`,
      message: `${bikeName} returned by ${custName}. Final balance: ${formatINR(rental.remainingAmount)}.`,
      entityType: 'Rental',
      entityId: String(rental._id),
      link: `/rentals/${rental._id}`,
      metadata: {
        rentalNumber: rental.rentalNumber,
        bikeName,
        customerName: custName,
        remainingAmount: rental.remainingAmount
      }
    });
  }

  async notifyPaymentReceived({ payment, rental, customer, partner }) {
    if (!payment?._id) return;
    const custName = customer?.name || rental?.customer?.name || 'Customer';
    const rentalRef = rental?.rentalNumber ? `#${rental.rentalNumber}` : 'booking';
    const method = payment.paymentMethod ? String(payment.paymentMethod).toUpperCase() : 'PAYMENT';
    const receiver = partner?.name ? ` · Received by ${partner.name}` : '';

    await this.emitToAllActive({
      dedupeKey: `payment_received:${payment._id}`,
      notificationType: 'payment_received',
      type: 'payment_pending',
      severity: 'info',
      title: `Payment Received (${rentalRef})`,
      message: `${formatINR(payment.amount)} received from ${custName} via ${method}${receiver}.`,
      entityType: 'Payment',
      entityId: String(payment._id),
      link: rental?._id ? `/rentals/${rental._id}` : '/ledger',
      metadata: {
        amount: payment.amount,
        rentalId: rental?._id ? String(rental._id) : '',
        rentalNumber: rental?.rentalNumber || '',
        customerName: custName,
        paymentMethod: method,
        receiptNumber: payment.receiptNumber || ''
      }
    });
  }

  async notifySettlementCompleted({ settlement, senderPartner, receiverPartner }) {
    if (!settlement?._id) return;
    const senderName = senderPartner?.name || 'Partner';
    const receiverName = receiverPartner?.name || 'Partner';
    const label = settlement.settlementType === 'expense' ? 'expense reimbursement' : 'rent settlement';

    // Resolve prior pending settlement alerts across users
    await Notification.updateMany(
      {
        notificationType: 'settlement_pending',
        isRead: false
      },
      { $set: { isRead: true, readAt: new Date() } }
    );

    const recipients = await this.getActiveRecipients();
    const targetIds = [];
    for (const p of [senderPartner, receiverPartner]) {
      const u = await this.getUserForPartner(p);
      if (u?._id) targetIds.push(u._id);
    }
    const finalTargets = targetIds.length > 0 ? targetIds : recipients.map((u) => u._id);

    await this.emitToUsers(finalTargets, {
      dedupeKey: `settlement_completed:${settlement._id}`,
      notificationType: 'settlement_completed',
      type: 'settlement_due',
      severity: 'info',
      title: `Settlement Completed`,
      message: `${senderName} paid ${formatINR(settlement.amount)} to ${receiverName} (${label})${settlement.reference ? ` · Ref: ${settlement.reference}` : ''}.`,
      entityType: 'Settlement',
      entityId: String(settlement._id),
      link: '/settlements',
      metadata: {
        amount: settlement.amount,
        senderName,
        receiverName,
        settlementType: settlement.settlementType,
        reference: settlement.reference || ''
      }
    });
  }

  async notifyMaintenanceCompleted({ maintenance, bike, partner }) {
    if (!maintenance?._id) return;
    const bikeName = bike?.name || 'Bike';

    // Mark older service_due / service_overdue notifications for this bike as resolved/read
    if (bike?._id) {
      await Notification.updateMany(
        {
          entityType: 'Bike',
          entityId: String(bike._id),
          notificationType: { $in: ['service_due', 'service_overdue'] },
          isRead: false
        },
        { $set: { isRead: true, readAt: new Date() } }
      );
    }

    await this.emitToAllActive({
      dedupeKey: `maintenance_completed:${maintenance._id}`,
      notificationType: 'maintenance_completed',
      type: 'service_due',
      severity: 'info',
      title: `Maintenance Logged: ${bikeName}`,
      message: `${String(maintenance.serviceType || 'service').replace('_', ' ')} recorded for ${bikeName} · Cost ${formatINR(maintenance.cost)}${partner?.name ? ` · Paid by ${partner.name}` : ''}.`,
      entityType: 'Maintenance',
      entityId: String(maintenance._id),
      link: bike?._id ? `/bikes/${bike._id}` : '/maintenance',
      metadata: {
        bikeId: bike?._id ? String(bike._id) : '',
        bikeName,
        cost: maintenance.cost,
        serviceType: maintenance.serviceType,
        nextServiceOdo: maintenance.nextServiceOdo || null
      }
    });
  }

  /* ── DATE / THRESHOLD SYNC (IST-accurate, idempotent, zero duplicates) ─── */

  async syncDueAlerts({ force = false } = {}) {
    const nowMs = Date.now();
    // Throttle automatic background sync on polling requests (at most once per 45s)
    if (!force && this._lastDueSyncAt && nowMs - this._lastDueSyncAt < 45000) {
      return;
    }
    if (this._syncPromise) {
      return this._syncPromise;
    }

    this._syncPromise = (async () => {
      try {
        this._lastDueSyncAt = Date.now();
        const now = new Date();
        const { key: istKey, start: istStart, end: istEnd } = getISTDayBounds(now);
        const in15Days = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

        const activeUsers = await this.getActiveRecipients();
        if (activeUsers.length === 0) return;
        const allUserIds = activeUsers.map((u) => u._id);

        // 1. Overdue active rentals (1 notification per rental, never duplicated!)
        const overdueRentals = await Rental.find({
          status: 'active',
          expectedEndDate: { $lt: now }
        })
          .populate('bike', 'name registrationNumber')
          .populate('customer', 'name')
          .lean();

        for (const r of overdueRentals) {
          await this.emitToUsers(allUserIds, {
            dedupeKey: `rental_overdue:${r._id}`,
            notificationType: 'rental_overdue',
            type: 'rental_due',
            severity: 'urgent',
            title: `Overdue Rental #${r.rentalNumber}`,
            message: `${r.bike?.name || 'Bike'} rented to ${r.customer?.name || 'Customer'} was due on ${formatISTDate(r.expectedEndDate)}.`,
            entityType: 'Rental',
            entityId: String(r._id),
            link: `/rentals/${r._id}`,
            metadata: {
              rentalNumber: r.rentalNumber,
              bikeName: r.bike?.name || '',
              customerName: r.customer?.name || '',
              expectedEndDate: r.expectedEndDate
            }
          });
        }

        // 2. Rentals scheduled for return today (IST, 1 per rental per IST day)
        const endingToday = await Rental.find({
          status: 'active',
          expectedEndDate: { $gte: istStart, $lte: istEnd }
        })
          .populate('bike', 'name registrationNumber')
          .populate('customer', 'name')
          .lean();

        for (const r of endingToday) {
          await this.emitToUsers(allUserIds, {
            dedupeKey: `return_today:${r._id}:${istKey}`,
            notificationType: 'return_today',
            type: 'rental_due',
            severity: 'info',
            title: `Return Scheduled Today #${r.rentalNumber}`,
            message: `${r.bike?.name || 'Bike'} is scheduled for return by ${r.customer?.name || 'Customer'} today.`,
            entityType: 'Rental',
            entityId: String(r._id),
            link: `/rentals/${r._id}`,
            metadata: {
              rentalNumber: r.rentalNumber,
              bikeName: r.bike?.name || '',
              customerName: r.customer?.name || '',
              expectedEndDate: r.expectedEndDate
            }
          });
        }

        // 3. Maintenance / Service & Insurance using ONLY real bike records
        const bikes = await Bike.find({ status: { $ne: 'inactive' } }).lean();
        for (const b of bikes) {
          if (b.nextServiceOdo && b.currentOdometer != null && b.nextServiceOdo > 0) {
            const kmRemaining = b.nextServiceOdo - b.currentOdometer;
            if (kmRemaining <= 0) {
              await this.emitToUsers(allUserIds, {
                dedupeKey: `service_overdue:${b._id}:${b.nextServiceOdo}`,
                notificationType: 'service_overdue',
                type: 'service_due',
                severity: 'urgent',
                title: `Service Overdue: ${b.name}`,
                message: `${b.name} (${b.registrationNumber || 'Fleet'}) crossed service threshold by ${Math.abs(kmRemaining)} km.`,
                entityType: 'Bike',
                entityId: String(b._id),
                link: `/bikes/${b._id}`,
                metadata: { bikeName: b.name, kmRemaining, nextServiceOdo: b.nextServiceOdo }
              });
            } else if (kmRemaining <= 500) {
              await this.emitToUsers(allUserIds, {
                dedupeKey: `service_due:${b._id}:${b.nextServiceOdo}`,
                notificationType: 'service_due',
                type: 'service_due',
                severity: 'warning',
                title: `Service Due Soon: ${b.name}`,
                message: `${b.name} (${b.registrationNumber || 'Fleet'}) is due for service in ${kmRemaining} km.`,
                entityType: 'Bike',
                entityId: String(b._id),
                link: `/bikes/${b._id}`,
                metadata: { bikeName: b.name, kmRemaining, nextServiceOdo: b.nextServiceOdo }
              });
            }
          }

          if (b.insuranceExpiryDate) {
            const expDate = new Date(b.insuranceExpiryDate);
            if (!Number.isNaN(expDate.getTime()) && expDate <= in15Days) {
              const expKey = getISTDateKey(expDate);
              await this.emitToUsers(allUserIds, {
                dedupeKey: `insurance_due:${b._id}:${expKey}`,
                notificationType: 'insurance_due',
                type: 'insurance_due',
                severity: expDate < now ? 'urgent' : 'warning',
                title: `Insurance Alert: ${b.name}`,
                message: `Insurance for ${b.name} ${expDate < now ? 'expired' : 'expires'} on ${formatISTDate(expDate)}.`,
                entityType: 'Bike',
                entityId: String(b._id),
                link: `/bikes/${b._id}`,
                metadata: { bikeName: b.name, insuranceExpiryDate: b.insuranceExpiryDate }
              });
            }
          }
        }

        // 4. Real Partner Settlement Pending (ONLY when >1 active partner AND non-zero debt)
        try {
          const balanceData = await settlementService.getPartnerBalances();
          if (
            !balanceData.isSoloMode &&
            Array.isArray(balanceData.recommendations) &&
            balanceData.recommendations.length > 0
          ) {
            for (const rec of balanceData.recommendations) {
              if (!rec || !rec.amount || rec.amount <= 0) continue;
              const fromKey = rec.senderId || rec.fromPartnerId || rec.senderName || 'from';
              const toKey = rec.receiverId || rec.toPartnerId || rec.receiverName || 'to';
              await this.emitToUsers(allUserIds, {
                dedupeKey: `settlement_pending:${fromKey}:${toKey}:${Math.round(rec.amount)}:${istKey}`,
                notificationType: 'settlement_pending',
                type: 'settlement_due',
                severity: 'info',
                title: 'Partner Settlement Pending',
                message: rec.label || `${rec.senderName} owes ${formatINR(rec.amount)} to ${rec.receiverName}.`,
                entityType: 'Settlement',
                entityId: String(fromKey),
                link: '/settlements',
                metadata: {
                  amount: rec.amount,
                  senderName: rec.senderName || '',
                  receiverName: rec.receiverName || ''
                }
              });
            }
          }
        } catch (e) {
          console.error('Settlement alert sync error:', e?.message || e);
        }
      } finally {
        this._syncPromise = null;
      }
    })();

    return this._syncPromise;
  }

  /** Fetch paginated non-archived notifications strictly for the authenticated user */
  async getUserNotifications(userId, { page = 1, limit = 30, unreadOnly = false } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 30));
    const filter = {
      recipientUserId: userId,
      isArchived: false
    };
    if (unreadOnly) filter.isRead = false;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({
        recipientUserId: userId,
        isArchived: false,
        isRead: false
      })
    ]);

    return {
      notifications,
      unreadCount,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        hasMore: safePage * safeLimit < total
      }
    };
  }
}

module.exports = new NotificationService();
