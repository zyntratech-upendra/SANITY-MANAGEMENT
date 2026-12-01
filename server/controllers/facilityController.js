const Facility = require('../models/Facility');
const User = require('../models/User');
const QRCode = require('qrcode');

// Generate QR code for a facility
const generateQR = async (code) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const targetUrl = `${clientUrl}/report/${code}`;
  try {
    return await QRCode.toDataURL(targetUrl, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 320,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
  } catch (err) {
    console.error('QR Generation failed:', err);
    return '';
  }
};

// GET all facilities
const getFacilities = async (req, res) => {
  try {
    const { zone, status, search, leadId, workerId } = req.query;
    let query = {};

    if (zone && zone !== 'ALL') {
      query.zone = zone;
    }
    if (status && status !== 'ALL') {
      query['status.availability'] = status;
    }
    if (leadId) {
      query['assignedLead.userId'] = leadId;
    }
    if (workerId) {
      query.$or = [
        { 'assignedWorker.userId': workerId },
        { 'assignedStaff.staffId': workerId },
      ];
    }
    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      query.$or = [
        { name: searchRegex },
        { code: searchRegex },
        { address: searchRegex },
        { buildingName: searchRegex },
      ];
    }

    const facilities = await Facility.find(query).sort({ updatedAt: -1 });
    res.json({ success: true, count: facilities.length, data: facilities });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET facility by ID or Code
const getFacility = async (req, res) => {
  try {
    const { idOrCode } = req.params;
    let facility;

    if (idOrCode.startsWith('TOILET-') || idOrCode.startsWith('FAC-')) {
      facility = await Facility.findOne({ code: idOrCode.toUpperCase() });
    } else if (idOrCode.match(/^[0-9a-fA-F]{24}$/)) {
      facility = await Facility.findById(idOrCode);
    } else {
      facility = await Facility.findOne({ code: idOrCode.toUpperCase() });
    }

    if (!facility) {
      return res.status(404).json({ success: false, message: 'Facility not found' });
    }

    res.json({ success: true, data: facility });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// CREATE new facility
const createFacility = async (req, res) => {
  try {
    const io = req.app.get('io');
    const {
      name,
      buildingName,
      zone,
      address,
      location,
      type,
      blocks,
      stallsCount,
      features,
      operatingHours,
      assignedLead,
      assignedWorker,
      assignedStaff,
    } = req.body;

    // Generate unique code if not provided
    let code = req.body.code ? req.body.code.toUpperCase().trim() : '';
    if (!code) {
      const count = await Facility.countDocuments();
      code = `TOILET-${String(count + 101).padStart(3, '0')}`;
    }

    // Check code uniqueness
    const existing = await Facility.findOne({ code });
    if (existing) {
      return res.status(400).json({ success: false, message: `Facility with code ${code} already exists.` });
    }

    const qrCodeData = await generateQR(code);

    // Default blocks if none provided
    const facilityBlocks = blocks && blocks.length > 0 ? blocks : [
      { blockName: 'Male Section', type: 'Male', stallsCount: stallsCount?.male || 3, urinalsCount: 3 },
      { blockName: 'Female Section', type: 'Female', stallsCount: stallsCount?.female || 4, urinalsCount: 0 },
      { blockName: 'Divyang / Accessible Stall', type: 'Accessible', stallsCount: stallsCount?.accessible || 1, urinalsCount: 0 },
    ];

    const totalStalls = facilityBlocks.reduce((acc, b) => acc + (Number(b.stallsCount) || 0) + (Number(b.urinalsCount) || 0), 0);

    const facility = new Facility({
      code,
      name,
      buildingName: buildingName || 'Main Public Complex',
      zone: zone || 'Central Ward',
      address,
      location: location || { lat: 28.6139, lng: 77.2090 },
      type: type || 'Male/Female Separate',
      blocks: facilityBlocks,
      totalStallsCount: totalStalls,
      stallsCount: stallsCount || { male: 3, female: 4, accessible: 1 },
      features: features || { accessible: true, babyCare: true, sanitaryVending: true, touchlessSensors: true },
      operatingHours: operatingHours || '24/7',
      assignedLead: assignedLead || { userId: null, name: 'Unassigned Ward Lead', email: '' },
      assignedWorker: assignedWorker || { userId: null, name: assignedStaff?.name || 'Unassigned Field Worker', phone: assignedStaff?.phone || '' },
      assignedStaff: assignedStaff || { staffId: assignedWorker?.userId?.toString() || '', name: assignedWorker?.name || 'Unassigned', phone: assignedWorker?.phone || '' },
      qrCodeData,
      status: {
        availability: 'AVAILABLE',
        cleanliness: 'EXCELLENT',
        lastCleanedAt: new Date(),
        nextScheduledClean: new Date(Date.now() + 4 * 60 * 60 * 1000),
      },
      telemetry: {
        waterLevel: 92,
        odorLevelPpm: 12,
        isOccupied: false,
        footfallCountToday: 0,
        soapLevel: 95,
        paperLevel: 85,
        sensorOnline: true,
        lastSensorUpdate: new Date(),
      },
    });

    await facility.save();

    if (io) {
      io.emit('facility:created', facility);
    }

    res.status(201).json({ success: true, data: facility });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// UPDATE facility general details
const updateFacility = async (req, res) => {
  try {
    const io = req.app.get('io');
    const { id } = req.params;
    const payload = { ...req.body };

    if (Array.isArray(payload.blocks) && payload.blocks.length > 0) {
      payload.totalStallsCount = payload.blocks.reduce(
        (acc, b) => acc + (Number(b.stallsCount) || 0) + (Number(b.urinalsCount) || 0),
        0
      );
    }

    const facility = await Facility.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
    if (!facility) {
      return res.status(404).json({ success: false, message: 'Facility not found' });
    }

    if (io) {
      io.emit('facility:updated', facility);
    }

    res.json({ success: true, data: facility });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// SANITATION STAFF updates facility cleanliness & availability
const updateStaffStatus = async (req, res) => {
  try {
    const io = req.app.get('io');
    const { id } = req.params;
    const { availability, cleanliness, staffName, notes, soapLevel, waterLevel } = req.body;

    const facility = await Facility.findById(id);
    if (!facility) {
      return res.status(404).json({ success: false, message: 'Facility not found' });
    }

    if (availability) facility.status.availability = availability;
    if (cleanliness) facility.status.cleanliness = cleanliness;

    if (cleanliness === 'EXCELLENT' || availability === 'AVAILABLE') {
      facility.status.lastCleanedAt = new Date();
      facility.status.nextScheduledClean = new Date(Date.now() + 4 * 60 * 60 * 1000);
      // Reset telemetry odor
      facility.telemetry.odorLevelPpm = 10;
    }

    if (soapLevel !== undefined) facility.telemetry.soapLevel = soapLevel;
    if (waterLevel !== undefined) facility.telemetry.waterLevel = waterLevel;

    await facility.save();

    if (io) {
      io.emit('facility:status_updated', {
        facility,
        staffName,
        notes,
        timestamp: new Date(),
      });
    }

    res.json({
      success: true,
      message: 'Facility sanitation status updated successfully',
      data: facility,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// DELETE facility
const deleteFacility = async (req, res) => {
  try {
    const io = req.app.get('io');
    const { id } = req.params;

    const facility = await Facility.findByIdAndDelete(id);
    if (!facility) {
      return res.status(404).json({ success: false, message: 'Facility not found' });
    }

    if (io) {
      io.emit('facility:deleted', { id });
    }

    res.json({ success: true, message: 'Facility deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// SEED realistic multi-ward Smart Sanitation Network (additive, preserves existing facilities)
const seedSmartNetwork = async (req, res) => {
  try {
    const io = req.app.get('io');
    const leadUser = await User.findOne({ role: 'MUNICIPAL_LEAD' });
    const workerUser = await User.findOne({ role: 'WORKER' });

    const sampleHubs = [
      {
        code: 'TOILET-101',
        name: 'Pushkar Ghat Main Pilgrim Sanitation Hub',
        buildingName: 'Pushkar Ghat Riverfront Pavilion',
        zone: 'Central Ward',
        address: 'Pushkar Ghat Road, Godavari Bund, Rajamahendravaram',
        location: { lat: 16.9942, lng: 81.7766 },
        blocks: [
          { blockName: 'Male Section (Stalls & Urinals)', type: 'Male', stallsCount: 5, urinalsCount: 6 },
          { blockName: 'Female Section (Private Cabins)', type: 'Female', stallsCount: 6, urinalsCount: 0 },
          { blockName: 'Divyang / Accessible & Baby Care', type: 'Accessible', stallsCount: 2, urinalsCount: 0 },
        ],
        totalStallsCount: 19,
        status: { availability: 'AVAILABLE', cleanliness: 'EXCELLENT', lastCleanedAt: new Date(Date.now() - 25 * 60000) },
        telemetry: { waterLevel: 96, odorLevelPpm: 9, isOccupied: false, footfallCountToday: 342, soapLevel: 92, paperLevel: 88, sensorOnline: true },
        ratings: { average: 4.9, count: 86 },
      },
      {
        code: 'TOILET-102',
        name: 'Kotilingala Ghat High-Footfall Complex',
        buildingName: 'Kotilingeswara Concourse',
        zone: 'North Ward',
        address: 'Kotilingala Temple Road, Godavari Riverfront',
        location: { lat: 17.0015, lng: 81.7712 },
        blocks: [
          { blockName: 'Pilgrim Changing & Wash Cabins', type: 'All-Gender', stallsCount: 8, urinalsCount: 4 },
          { blockName: 'Accessible Divyang Pavilion', type: 'Accessible', stallsCount: 2, urinalsCount: 0 },
        ],
        totalStallsCount: 14,
        status: { availability: 'OCCUPIED', cleanliness: 'EXCELLENT', lastCleanedAt: new Date(Date.now() - 45 * 60000) },
        telemetry: { waterLevel: 88, odorLevelPpm: 14, isOccupied: true, footfallCountToday: 294, soapLevel: 81, paperLevel: 76, sensorOnline: true },
        ratings: { average: 4.8, count: 62 },
      },
      {
        code: 'TOILET-103',
        name: 'Saraswati Ghat Automated Smart Pod',
        buildingName: 'Saraswati VIP Protocol Pavilion',
        zone: 'North Ward',
        address: 'Saraswati Ghat Approach Road, Godavari Bund',
        location: { lat: 16.9912, lng: 81.7788 },
        blocks: [
          { blockName: 'Touchless Smart Pods', type: 'All-Gender', stallsCount: 3, urinalsCount: 1 },
          { blockName: 'Divyang Assisted Access', type: 'Accessible', stallsCount: 1, urinalsCount: 0 },
        ],
        totalStallsCount: 5,
        status: { availability: 'CLEANING_IN_PROGRESS', cleanliness: 'SATISFACTORY', lastCleanedAt: new Date(Date.now() - 120 * 60000) },
        telemetry: { waterLevel: 74, odorLevelPpm: 22, isOccupied: false, footfallCountToday: 118, soapLevel: 65, paperLevel: 62, sensorOnline: true },
        ratings: { average: 4.5, count: 39 },
      },
      {
        code: 'TOILET-104',
        name: 'Markandeya Ghat Pilgrim Complex',
        buildingName: 'Markandeya Temple Precinct Pavilion',
        zone: 'South Ward',
        address: 'Markandeya Swamy Temple Road, Godavari Bund',
        location: { lat: 16.9978, lng: 81.7735 },
        blocks: [
          { blockName: 'Pilgrim Male Concourse', type: 'Male', stallsCount: 6, urinalsCount: 8 },
          { blockName: 'Pilgrim Female Concourse', type: 'Female', stallsCount: 6, urinalsCount: 0 },
          { blockName: 'Divyang Wheelchair Unit', type: 'Accessible', stallsCount: 2, urinalsCount: 0 },
        ],
        totalStallsCount: 22,
        status: { availability: 'MAINTENANCE_REQUIRED', cleanliness: 'CRITICAL_UNHYGIENIC', lastCleanedAt: new Date(Date.now() - 280 * 60000) },
        telemetry: { waterLevel: 16, odorLevelPpm: 54, isOccupied: false, footfallCountToday: 412, soapLevel: 12, paperLevel: 18, sensorOnline: true },
        ratings: { average: 3.4, count: 95 },
      },
      {
        code: 'TOILET-105',
        name: 'Central Railway Junction Bio-Toilet Hub',
        buildingName: 'Passenger Transit Concourse',
        zone: 'East Ward',
        address: 'Platform 1 Circulating Area, Main Junction',
        location: { lat: 17.0050, lng: 81.7820 },
        blocks: [
          { blockName: 'North Wing Bio-Toilets', type: 'Male', stallsCount: 4, urinalsCount: 4 },
          { blockName: 'South Wing Bio-Toilets', type: 'Female', stallsCount: 4, urinalsCount: 0 },
          { blockName: 'Accessible Divyang Unit', type: 'Accessible', stallsCount: 2, urinalsCount: 0 },
        ],
        totalStallsCount: 14,
        status: { availability: 'AVAILABLE', cleanliness: 'EXCELLENT', lastCleanedAt: new Date(Date.now() - 40 * 60000) },
        telemetry: { waterLevel: 92, odorLevelPpm: 11, isOccupied: false, footfallCountToday: 525, soapLevel: 86, paperLevel: 82, sensorOnline: true },
        ratings: { average: 4.7, count: 112 },
      },
      {
        code: 'TOILET-106',
        name: 'Morampudi RTC Terminal Sanitation Center',
        buildingName: 'Intercity Bus Terminus Concourse',
        zone: 'South Ward',
        address: 'RTC Bus Station Complex, Morampudi Junction',
        location: { lat: 16.9850, lng: 81.8020 },
        blocks: [
          { blockName: 'Concourse Male Wing', type: 'Male', stallsCount: 6, urinalsCount: 8 },
          { blockName: 'Concourse Female Wing', type: 'Female', stallsCount: 6, urinalsCount: 0 },
          { blockName: 'Baby Care & Accessible Unit', type: 'Accessible', stallsCount: 2, urinalsCount: 0 },
        ],
        totalStallsCount: 22,
        status: { availability: 'AVAILABLE', cleanliness: 'NEEDS_ATTENTION', lastCleanedAt: new Date(Date.now() - 190 * 60000) },
        telemetry: { waterLevel: 48, odorLevelPpm: 36, isOccupied: true, footfallCountToday: 480, soapLevel: 38, paperLevel: 34, sensorOnline: true },
        ratings: { average: 3.9, count: 77 },
      },
    ];

    const upserted = [];
    for (const hub of sampleHubs) {
      const qrCodeData = await generateQR(hub.code);
      const doc = await Facility.findOneAndUpdate(
        { code: hub.code },
        {
          ...hub,
          qrCodeData,
          features: { accessible: true, babyCare: true, sanitaryVending: true, touchlessSensors: true },
          operatingHours: '24/7',
          assignedLead: leadUser
            ? { userId: leadUser._id, name: leadUser.name, email: leadUser.email }
            : { name: 'Unassigned Municipal Lead', email: '' },
          assignedWorker: workerUser
            ? { userId: workerUser._id, name: workerUser.name, phone: workerUser.phone || '' }
            : { name: 'Unassigned Field Worker', phone: '' },
          assignedStaff: workerUser
            ? { staffId: workerUser._id.toString(), name: workerUser.name, phone: workerUser.phone || '' }
            : { staffId: '', name: 'Unassigned', phone: '' },
        },
        { upsert: true, new: true }
      );
      upserted.push(doc);
    }

    if (leadUser) {
      const allIds = (await Facility.find({}, '_id')).map((f) => f._id);
      leadUser.allottedFacilities = allIds;
      await leadUser.save();
    }
    if (workerUser) {
      const allIds = (await Facility.find({}, '_id')).map((f) => f._id);
      workerUser.allottedFacilities = allIds;
      await workerUser.save();
    }

    if (io) {
      upserted.forEach((f) => io.emit('facility:updated', f));
    }

    res.status(201).json({
      success: true,
      message: `Synchronized ${upserted.length} Smart Sanitation Hubs into MongoDB Atlas.`,
      count: upserted.length,
      data: upserted,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getFacilities,
  getFacility,
  createFacility,
  updateFacility,
  updateStaffStatus,
  deleteFacility,
  seedSmartNetwork,
  generateQR,
};

