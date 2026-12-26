const Partner = require('../models/Partner');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const User = require('../models/User');
const settlementService = require('../services/settlementService');
const ledgerService = require('../services/ledgerService');

exports.getAllPartners = async (req, res) => {
  try {
    const data = await settlementService.getPartnerBalances();
    return res.json(data);
  } catch (err) {
    console.error('getAllPartners error:', err);
    return res.status(500).json({ message: 'Error retrieving partners.' });
  }
};

exports.getPartnerById = async (req, res) => {
  try {
    const partner = await Partner.findById(req.params.id);
    if (!partner) return res.status(404).json({ message: 'Partner not found.' });

    const data = await settlementService.getPartnerBalances();
    const partnerStats = data.partners.find((p) => p.partnerId.toString() === partner._id.toString()) || {};

    const Rental = require('../models/Rental');
    const validRentals = await Rental.find({ status: { $ne: 'cancelled' } }).distinct('_id');

    const paymentsCollected = await Payment.find({
      receivedByPartner: partner._id,
      rental: { $in: validRentals }
    })
      .populate('rental customer')
      .sort({ paymentDate: -1 })
      .lean();

    const expensesPaid = await Expense.find({ paidByPartner: partner._id })
      .populate('bike')
      .sort({ expenseDate: -1 })
      .lean();

    const settlementsSent = await Settlement.find({ senderPartner: partner._id, status: 'completed' })
      .populate('receiverPartner', 'name avatar')
      .sort({ settlementDate: -1 })
      .lean();

    const settlementsReceived = await Settlement.find({ receiverPartner: partner._id, status: 'completed' })
      .populate('senderPartner', 'name avatar')
      .sort({ settlementDate: -1 })
      .lean();

    return res.json({
      partner,
      stats: partnerStats,
      paymentsCollected,
      expensesPaid,
      settlementsSent,
      settlementsReceived
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error fetching partner profile.' });
  }
};

exports.createPartner = async (req, res) => {
  try {
    const { name, email, phone, sharePercentage, initialCapital, notes, password } = req.body;
    if (!name) return res.status(400).json({ message: 'Partner name is required.' });

    const cleanEmail = email ? email.trim().toLowerCase() : '';
    const cleanName = name.trim();

    const partner = await Partner.create({
      name: cleanName,
      email: cleanEmail,
      phone: phone ? phone.trim() : '',
      sharePercentage: Number(sharePercentage) || 50,
      initialCapital: Number(initialCapital) || 0,
      notes: notes || ''
    });

    // Create User login account for the partner if email is provided
    let userCreated = false;
    if (cleanEmail) {
      const partnerPassword = password && password.trim()
        ? password.trim()
        : `${cleanName.split(' ')[0].toLowerCase()}@tx123`;

      let user = await User.findOne({ email: cleanEmail });
      if (!user) {
        user = await User.create({
          name: cleanName,
          email: cleanEmail,
          password: partnerPassword,
          phone: partner.phone,
          role: 'partner',
          partnerId: partner._id
        });
        userCreated = true;
      } else {
        user.partnerId = partner._id;
        if (password && password.trim()) user.password = password.trim();
        await user.save();
        userCreated = true;
      }
      partner.userId = user._id;
      await partner.save();
    }

    await ledgerService.recordAudit({
      action: 'PARTNER_ADDED',
      entityType: 'Partner',
      entityId: partner._id,
      userId: req.user?._id,
      userName: req.user?.name || 'Owner',
      details: `Added new partner ${partner.name} with ${partner.sharePercentage}% profit share.${userCreated ? ' Login access enabled.' : ''}`
    });

    return res.status(201).json({ message: 'Partner added successfully.', partner });
  } catch (err) {
    return res.status(500).json({ message: 'Error creating partner.' });
  }
};

exports.setPartnerLoginAccess = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, password } = req.body;
    if (!password || password.trim().length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const partner = await Partner.findById(id);
    if (!partner) return res.status(404).json({ message: 'Partner not found.' });

    const loginEmail = (email || partner.email || '').trim().toLowerCase();
    if (!loginEmail) {
      return res.status(400).json({ message: 'A valid email address is required for partner login.' });
    }

    partner.email = loginEmail;
    await partner.save();

    let user = await User.findOne({
      $or: [{ partnerId: partner._id }, { email: loginEmail }]
    });

    if (user) {
      user.email = loginEmail;
      user.name = partner.name;
      user.password = password.trim();
      user.partnerId = partner._id;
      if (user.role !== 'owner') user.role = 'partner';
      await user.save();
    } else {
      user = await User.create({
        name: partner.name,
        email: loginEmail,
        password: password.trim(),
        phone: partner.phone || '',
        role: 'partner',
        partnerId: partner._id
      });
    }

    partner.userId = user._id;
    await partner.save();

    await ledgerService.recordAudit({
      action: 'PARTNER_LOGIN_CONFIGURED',
      entityType: 'Partner',
      entityId: partner._id,
      userId: req.user?._id,
      userName: req.user?.name || 'Owner',
      details: `Configured login credentials for partner ${partner.name} (${loginEmail}).`
    });

    return res.json({
      message: `Login access configured successfully for ${partner.name}.`,
      partnerId: partner._id,
      email: loginEmail
    });
  } catch (err) {
    console.error('setPartnerLoginAccess error:', err);
    return res.status(500).json({ message: 'Error configuring partner login credentials.' });
  }
};

exports.updatePartner = async (req, res) => {
  try {
    const partner = await Partner.findById(req.params.id);
    if (!partner) return res.status(404).json({ message: 'Partner not found.' });

    const { status, name, email, phone, sharePercentage, initialCapital, notes, avatar } = req.body;

    if (status === 'inactive') {
      req.params.id = partner._id.toString();
      return exports.deactivatePartner(req, res);
    }

    if (name !== undefined) partner.name = name.trim();
    if (email !== undefined) partner.email = email.trim().toLowerCase();
    if (phone !== undefined) partner.phone = phone.trim();
    if (sharePercentage !== undefined) partner.sharePercentage = Number(sharePercentage);
    if (initialCapital !== undefined) partner.initialCapital = Number(initialCapital);
    if (notes !== undefined) partner.notes = notes;
    if (avatar !== undefined) partner.avatar = avatar;
    if (status === 'active') partner.status = 'active';
    await partner.save();

    await ledgerService.recordAudit({
      action: 'PARTNER_UPDATED',
      entityType: 'Partner',
      entityId: partner._id,
      userId: req.user?._id,
      userName: req.user?.name || 'Owner',
      details: `Updated partner profile for ${partner.name}.`
    });

    return res.json({ message: 'Partner updated successfully.', partner });
  } catch (err) {
    return res.status(500).json({ message: 'Error updating partner.' });
  }
};

exports.deactivatePartner = async (req, res) => {
  try {
    const partner = await Partner.findById(req.params.id);
    if (!partner) return res.status(404).json({ message: 'Partner not found.' });

    if (partner.status === 'inactive') {
      return res.json({ message: `${partner.name} is already inactive/archived.`, partner });
    }

    // Protect owner account from accidental deactivation
    const ownerUser = await User.findOne({
      role: 'owner',
      $or: [
        { partnerId: partner._id },
        ...(partner.email ? [{ email: partner.email.toLowerCase().trim() }] : [])
      ]
    });
    if (ownerUser) {
      return res.status(400).json({ message: 'Cannot remove or deactivate the owner account.' });
    }

    const activePartners = await Partner.find({ status: 'active' });
    if (activePartners.length <= 1) {
      return res.status(400).json({ message: 'Cannot remove the last remaining active partner.' });
    }

    // Soft-deactivate partner so all historical payments/expenses/rentals keep valid references
    partner.status = 'inactive';
    partner.sharePercentage = 0;
    partner.userId = undefined;
    await partner.save();

    // Revoke / remove linked non-owner User login account(s)
    const userFilter = {
      role: { $ne: 'owner' },
      $or: [
        { partnerId: partner._id },
        ...(partner.email ? [{ email: partner.email.toLowerCase().trim() }] : [])
      ]
    };
    const deletedUsers = await User.deleteMany(userFilter);

    // Rebalance remaining active partners to sum cleanly to 100% (100% for solo owner)
    const remaining = await Partner.find({ status: 'active' });
    if (remaining.length === 1) {
      remaining[0].sharePercentage = 100;
      await remaining[0].save();
    } else if (remaining.length > 1) {
      const totalRemaining = remaining.reduce((sum, p) => sum + (p.sharePercentage || 0), 0);
      let runningTotal = 0;
      for (let i = 0; i < remaining.length; i++) {
        if (i === remaining.length - 1) {
          remaining[i].sharePercentage = Number(Math.max(0, 100 - runningTotal).toFixed(2));
        } else {
          const share = totalRemaining > 0
            ? Number((((remaining[i].sharePercentage || 0) / totalRemaining) * 100).toFixed(2))
            : Number((100 / remaining.length).toFixed(2));
          remaining[i].sharePercentage = share;
          runningTotal += share;
        }
        await remaining[i].save();
      }
    }

    await ledgerService.recordAudit({
      action: 'PARTNER_DEACTIVATED',
      entityType: 'Partner',
      entityId: partner._id,
      userId: req.user?._id,
      userName: req.user?.name || 'Owner',
      details: `Deactivated/archived former partner ${partner.name}, revoked ${deletedUsers.deletedCount || 0} login account(s), and rebalanced remaining active partner share(s) to 100%.`
    });

    return res.json({
      message: `${partner.name} has been removed and archived. Login access revoked and remaining ownership updated to 100%.`,
      partner,
      isSoloMode: remaining.length <= 1
    });
  } catch (err) {
    console.error('deactivatePartner error:', err);
    return res.status(500).json({ message: 'Error removing partner.' });
  }
};

exports.getPartnerWallet = async (req, res) => {
  try {
    const data = await settlementService.getPartnerVirtualLedger(req.params.id);
    return res.json(data);
  } catch (err) {
    console.error('getPartnerWallet error:', err);
    return res.status(500).json({ message: err.message || 'Error fetching partner wallet.' });
  }
};
