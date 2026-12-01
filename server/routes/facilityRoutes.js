const express = require('express');
const router = express.Router();
const {
  getFacilities,
  getFacility,
  createFacility,
  updateFacility,
  updateStaffStatus,
  deleteFacility,
  seedSmartNetwork,
} = require('../controllers/facilityController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/seed-network', protect, authorize('ADMIN'), seedSmartNetwork);
router.get('/', getFacilities);
router.get('/:idOrCode', getFacility);
router.post('/', createFacility);
router.put('/:id', updateFacility);
router.patch('/:id/staff-status', updateStaffStatus);
router.delete('/:id', deleteFacility);

module.exports = router;

