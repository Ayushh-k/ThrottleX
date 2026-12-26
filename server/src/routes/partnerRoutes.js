const express = require('express');
const router = express.Router();
const partnerController = require('../controllers/partnerController');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/', authenticate, partnerController.getAllPartners);
router.get('/:id/wallet', authenticate, partnerController.getPartnerWallet);
router.get('/:id', authenticate, partnerController.getPartnerById);
router.post('/', authenticate, requireRole('owner'), partnerController.createPartner);
router.post('/:id/login-access', authenticate, requireRole('owner'), partnerController.setPartnerLoginAccess);
router.post('/:id/deactivate', authenticate, requireRole('owner'), partnerController.deactivatePartner);
router.put('/:id', authenticate, requireRole('owner'), partnerController.updatePartner);
router.delete('/:id', authenticate, requireRole('owner'), partnerController.deactivatePartner);

module.exports = router;
