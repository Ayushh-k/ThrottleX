const calculationService = require('../services/calculationService');
const settlementService = require('../services/settlementService');
const notificationService = require('../services/notificationService');
const Bike = require('../models/Bike');
const Rental = require('../models/Rental');
const Expense = require('../models/Expense');
const Transaction = require('../models/Transaction');

exports.getDashboardData = async (req, res) => {
  try {
    const { timeframe = 'month', startDate, endDate } = req.query;

    // 1. Core Financial Overview
    const financialOverview = await calculationService.getFinancialOverview(startDate, endDate);

    // 2. Partner Settlement Status
    const partnerData = await settlementService.getPartnerBalances();
    const totalAmountPayable = partnerData.recommendations.reduce((sum, r) => sum + r.amount, 0);

    // 3. Analytics Charts
    const analytics = await calculationService.getAnalyticsData(timeframe);

    // 4. Bike Dashboard Cards (This Month metrics)
    const now = new Date();
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const bikes = await Bike.find({ status: { $ne: 'inactive' } }).lean();
    const bikeCards = await Promise.all(
      bikes.map(async (bike) => {
        const monthRentals = await Rental.find({
          bike: bike._id,
          startDate: { $gte: startOfCurrentMonth },
          status: { $ne: 'cancelled' }
        }).lean();

        const monthRevenue = monthRentals.reduce((sum, r) => sum + (r.totalAmount || 0), 0);
        
        // Month expenses for this specific bike
        const monthExpenses = await Expense.find({
          bike: bike._id,
          expenseDate: { $gte: startOfCurrentMonth }
        }).lean();
        const thisMonthExpenses = monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
        const thisMonthProfit = monthRevenue - thisMonthExpenses;

        const allTimeStats = await calculationService.getBikeFinancials(bike._id);

        return {
          id: bike._id,
          name: bike.name,
          brand: bike.brand,
          model: bike.model,
          variant: bike.variant,
          registrationNumber: bike.registrationNumber,
          status: bike.status,
          defaultDailyRate: bike.defaultDailyRate,
          defaultHourlyRate: bike.defaultHourlyRate || Math.round(bike.defaultDailyRate / 8) || 120,
          imageUrl: bike.imageUrl,
          currentOdometer: bike.currentOdometer,
          thisMonthRentals: monthRentals.length,
          thisMonthRevenue: monthRevenue,
          thisMonthExpenses,
          thisMonthProfit,
          allTimeRevenue: allTimeStats.totalRevenue,
          allTimeExpenses: allTimeStats.totalExpenses,
          allTimeProfit: allTimeStats.netProfit,
          totalRentalDays: allTimeStats.totalRentalDays
        };
      })
    );

    // 5. Recent Financial Transactions
    const recentTransactions = await Transaction.find()
      .sort({ date: -1, createdAt: -1 })
      .limit(8)
      .populate('bike paidByPartner receivedByPartner customer')
      .lean();

    // 6. Real-time Cash Position & Liquidity Overview
    const cashFlow = await calculationService.getCashFlowOverview();

    // 7. Refresh due alerts (throttled & per-user) and get top notifications
    let alerts = [];
    let unreadAlertsCount = 0;
    try {
      await notificationService.syncDueAlerts();
      const userId = req.user?._id || req.user?.id;
      if (userId) {
        const notifRes = await notificationService.getUserNotifications(userId, { page: 1, limit: 5 });
        alerts = notifRes.notifications || [];
        unreadAlertsCount = notifRes.unreadCount || 0;
      }
    } catch (notifErr) {
      console.error('Dashboard alerts sync warning:', notifErr?.message || notifErr);
    }

    // 8. Corbel Analytics Data (100% Real MongoDB Rentals & Fleet Metrics)
    const allValidRentals = await Rental.find({ status: { $ne: 'cancelled' } })
      .select('startDate totalAmount amountPaid rentalType status')
      .lean();

    const curYear = now.getFullYear();
    const prevYear = curYear - 1;
    const revCur = Array(12).fill(0);
    const revPrev = Array(12).fill(0);
    const tripsCur = Array(12).fill(0);
    const tripsPrev = Array(12).fill(0);

    // 4 time-slots x 7 weekdays (Mon=0..Sun=6), adjusted to IST (+5:30)
    const heatmap = [
      Array(7).fill(0), // 6 AM - 10 AM
      Array(7).fill(0), // 10 AM - 2 PM
      Array(7).fill(0), // 2 PM - 6 PM
      Array(7).fill(0)  // 6 PM - 11 PM (and overnight)
    ];

    let dailyCount = 0;
    let hourlyCount = 0;
    let otherCount = 0;

    allValidRentals.forEach((r) => {
      const dt = new Date(r.startDate);
      if (Number.isNaN(dt.getTime())) return;

      // IST offset (+330 min) for realistic India pickup heatmap
      const ist = new Date(dt.getTime() + 330 * 60 * 1000);
      const yr = ist.getUTCFullYear();
      const mo = ist.getUTCMonth();
      const amt = Number(r.totalAmount || 0);

      if (yr === curYear) {
        revCur[mo] += amt;
        tripsCur[mo] += 1;
      } else if (yr === prevYear) {
        revPrev[mo] += amt;
        tripsPrev[mo] += 1;
      }

      const jsDay = ist.getUTCDay(); // 0=Sun..6=Sat
      const col = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
      const hr = ist.getUTCHours();
      const row = hr < 10 ? 0 : hr < 14 ? 1 : hr < 18 ? 2 : 3;
      heatmap[row][col] += 1;

      const rt = (r.rentalType || '').toLowerCase();
      if (rt === 'hourly') hourlyCount += 1;
      else if (rt === 'daily' || rt === 'weekly' || rt === 'monthly') dailyCount += 1;
      else otherCount += 1;
    });

    const totalFleetCount = Math.max(1, bikes.length);
    const activeCount = bikes.filter((b) => b.status === 'rented').length;
    const utilRate = Math.min(100, Math.round((activeCount / totalFleetCount) * 100));
    const margin = Math.max(0, Math.min(100, Number(financialOverview.profitMargin || 0)));
    const totalRevAll = Number(financialOverview.totalRevenue || 0);
    const totalRecAll = Number(financialOverview.totalReceivable || 0);
    const collectionRate = totalRevAll > 0 ? Math.max(0, Math.min(100, Math.round(((totalRevAll - totalRecAll) / totalRevAll) * 100))) : 100;
    const fleetScore = Math.max(
      0,
      Math.min(100, Math.round(utilRate * 0.35 + margin * 0.35 + collectionRate * 0.3))
    );

    const corbel = {
      monthlyRevenue: {
        year: curYear,
        prevYear,
        current: revCur.map((v) => Math.round(v)),
        previous: revPrev.map((v) => Math.round(v)),
        tripsCurrent: tripsCur,
        tripsPrevious: tripsPrev
      },
      heatmap,
      bookingMix: {
        total: allValidRentals.length,
        parts: [
          { label: 'Daily / Multi-day', value: dailyCount },
          { label: 'Hourly Trips', value: hourlyCount },
          { label: 'Custom / Other', value: otherCount }
        ].filter((p) => p.value > 0)
      },
      fleetScore: {
        score: fleetScore,
        utilization: utilRate,
        collectionRate,
        headline:
          fleetScore >= 75
            ? 'Fleet performing strongly'
            : fleetScore >= 45
            ? 'Healthy steady operations'
            : 'Room to boost bookings',
        note: `${activeCount}/${bikes.length} bikes currently on road · ${collectionRate}% payments collected${partnerData.isSoloMode ? ' · Solo Owner Mode' : ''}.`
      }
    };

    return res.json({
      summary: {
        ...financialOverview,
        amountPayable: totalAmountPayable
      },
      cashFlow,
      analytics,
      corbel,
      bikeCards,
      partnerSummary: {
        partners: partnerData.partners,
        isSoloMode: partnerData.isSoloMode,
        realizedProfit: partnerData.realizedProfit,
        recommendations: partnerData.recommendations
      },
      recentTransactions,
      alerts: alerts.slice(0, 5),
      unreadAlertsCount
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ message: 'Error retrieving dashboard analytics.' });
  }
};
