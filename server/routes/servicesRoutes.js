const db = require('../db');
const express = require('express');
const router = express.Router();
const {
  getUniversalPricesForVehicle,
  getUniversalServices,
} = require('../utils/estimationService');

// Helper function to get or create a vehicle and return vehicle_id
const getOrCreateVehicle = async (vehicle) => {
  try {
    // Try to find vehicle by VIN if provided
    if (vehicle.vin) {
      const existingByVin = await db.oneOrNone(
        'SELECT vehicle_id FROM "Vehicles" WHERE vin_number = $1',
        [vehicle.vin]
      );
      if (existingByVin) {
        return existingByVin.vehicle_id;
      }
    }

    // Try to find vehicle by make, model, year, and trim
    const existingBySpecs = await db.oneOrNone(
      'SELECT vehicle_id FROM "Vehicles" WHERE make = $1 AND model = $2 AND year = $3 AND (trim = $4 OR ($4 = \'\' AND trim IS NULL))',
      [vehicle.make, vehicle.model, parseInt(vehicle.year, 10), vehicle.trim || '']
    );

    if (existingBySpecs) {
      return existingBySpecs.vehicle_id;
    }

    // Create new vehicle (user_id is NULL for now, can be linked later when user logs in)
    const newVehicle = await db.one(
      'INSERT INTO "Vehicles" (vin_number, make, model, year, trim, created_at) VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) RETURNING vehicle_id',
      [vehicle.vin || null, vehicle.make, vehicle.model, parseInt(vehicle.year, 10), vehicle.trim || '']
    );

    console.log('✅ New vehicle created with ID:', newVehicle.vehicle_id);
    return newVehicle.vehicle_id;
  } catch (error) {
    console.error('Error in getOrCreateVehicle:', error);
    throw error;
  }
};

// GET /api/services/universal - Get the temporary Popular service catalog
router.get('/universal', async (req, res) => {
  try {
    const services = await getUniversalServices();
    res.json({ services });
  } catch (error) {
    console.error('Error fetching universal services:', error);
    res.status(500).json({ error: 'Failed to fetch universal services' });
  }
});

// POST /api/services/estimate - Return universal prices for a vehicle
router.post('/estimate', async (req, res) => {
  const { vehicle } = req.body;

  if (!vehicle) {
    return res.status(400).json({ error: 'Vehicle information is required' });
  }

  try {
    // Step 1: Get or create vehicle
    console.log(`🔍 Looking up vehicle: ${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`);
    const vehicleId = await getOrCreateVehicle(vehicle);
    console.log(`✅ Vehicle ID: ${vehicleId}`);

    const estimates = await getUniversalPricesForVehicle(vehicleId);

    res.json({
      vehicleId,
      estimates,
      source: 'universal',
    });
  } catch (error) {
    console.error('❌ Error in estimate endpoint:', error);
    res.status(500).json({ error: 'Failed to process estimates' });
  }
});

// GET /api/services/list - Get all active services with their questions/answers
router.get('/', async (req, res) => {
    try {
        const servicesData = await db.any(`
            SELECT
                s.service_id, s.category, s.name, s.description, s.service_active,
                q.question_id, q.question_text, q.question_order,
                a.answer_id, a.answer_text, a.is_option, a.answer_order
            FROM "Services" s
            LEFT JOIN "PopupQuestions" q ON s.service_id = q.service_id
            LEFT JOIN "PopupAnswers" a ON q.question_id = a.question_id
            WHERE s.service_active = true
            ORDER BY s.category, s.name, q.question_order, a.answer_order
        `);

        // Group services, questions, and answers
        const servicesMap = {};
        servicesData.forEach(row => {
            if (!servicesMap[row.service_id]) {
                servicesMap[row.service_id] = {
                    id: row.service_id,
                    cat: row.category,
                    name: row.name,
                    desc: row.description,
                    questions: []
                };
            }

            if (row.question_id) {
                let q = servicesMap[row.service_id].questions.find(quest => quest.id === row.question_id);
                if (!q) {
                    q = {
                        id: row.question_id,
                        text: row.question_text,
                        order: row.question_order,
                        type: row.is_option ? 'select' : 'text', // Simplistic heuristic
                        options: []
                    };
                    servicesMap[row.service_id].questions.push(q);
                }

                if (row.answer_id && row.is_option) {
                    q.type = 'select'; // If it has options, it's a select
                    if (!q.options.includes(row.answer_text)) {
                        q.options.push(row.answer_text);
                    }
                } else if (row.answer_id) {
                    q.type = 'text'; // Fallback
                }
            }
        });

        res.json({ services: Object.values(servicesMap) });
    } catch (err) {
        console.error('Error fetching services list:', err);
        res.status(500).json({ error: 'Failed to fetch services' });
    }
});

// GET /api/services/:id - get service by ID
router.get('/:id', async (req, res) => {
    const service = await db.oneOrNone('SELECT * FROM "Services" WHERE service_id = $1', [req.params.id]);
    if (!service) return res.status(404).json({ error: 'Service not found' });
    res.json({ service });
});

// GET /api/services/category/:category - get services by category
router.get('category/:category', async (req, res, next) => {
    const { category } = req.params;
    try {
        const services = await db.multi(
            'SELECT * FROM "Services" WHERE LOWER(category) = LOWER($1)',
            [category]
        );

        res.json({ services });
    } catch (err) {
        next(err);
    }
});

module.exports = router;

