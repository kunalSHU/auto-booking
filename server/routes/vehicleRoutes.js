const express = require('express');
const router = express.Router();
const db = require('../db');

const fetchFn = (...args) => (globalThis.fetch ? globalThis.fetch(...args) : import('node-fetch').then(m => m.default(...args)));

// Helper function to fetch with timeout (20s to allow for Cloud Run cold starts)
const fetchWithTimeout = (url, options = {}, timeoutMs = 20000) => {
  return Promise.race([
    fetchFn(url, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`External cars API timeout after ${timeoutMs}ms`)), timeoutMs)
    )
  ]);
};

const getVehicleImage = async ({ make, model, trim, year, color }) => {
  const imageUrl = `https://cdn.imagin.studio/getImage?customer=pandahub-ca&make=${encodeURIComponent(make)}&modelFamily=${encodeURIComponent(model)}&modelYear=${year}&trim=${encodeURIComponent(trim)}&angle=28&zoomLevel=30&width=800&countryCode=us&paintdescription=${encodeURIComponent(color)}`;
  const imageResponse = await fetchWithTimeout(imageUrl);
  if (!imageResponse.ok) return null;

  const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
  return `data:image/jpeg;base64,${imageBuffer.toString('base64')}`;
};

router.get('/search', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const terms = query.split(/\s+/).filter(Boolean);

  if (query.length < 2 || query.length > 80) {
    return res.status(400).json({ error: 'Search text must be between 2 and 80 characters' });
  }

  try {
    const conditions = terms
      .map((_, index) => `CONCAT_WS(' ', year::text, make, model, trim) ILIKE $${index + 1}`)
      .join(' AND ');
    const vehicles = await db.any(
      `SELECT DISTINCT year, BTRIM(make) AS make, BTRIM(model) AS model, BTRIM(trim) AS model_trim
       FROM "Vehicles"
       WHERE year IS NOT NULL
         AND NULLIF(BTRIM(make), '') IS NOT NULL
         AND NULLIF(BTRIM(model), '') IS NOT NULL
         AND NULLIF(BTRIM(trim), '') IS NOT NULL
         AND ${conditions}
       ORDER BY year DESC, make, model, model_trim
       LIMIT 50`,
      terms.map(term => `%${term}%`)
    );

    return res.json(vehicles.map(vehicle => ({
      ...vehicle,
      model_year: Number(vehicle.year),
    })));
  } catch (error) {
    console.error('Error searching vehicles:', error);
    return res.status(500).json({ error: 'Failed to search vehicles' });
  }
});

router.post('/image', async (req, res, next) => {
  const { make, model, trim = '', year, color = 'white' } = req.body || {};
  const modelYear = Number(year);

  if (
    typeof make !== 'string' || !make.trim() ||
    typeof model !== 'string' || !model.trim() ||
    typeof trim !== 'string' ||
    !Number.isInteger(modelYear) || modelYear < 1886
  ) {
    return res.status(400).json({ error: 'A valid make, model, year, and trim are required' });
  }

  const supportedPaints = new Set(['white', 'black', 'silver', 'gray', 'blue', 'red']);
  const paintDescription = typeof color === 'string' && supportedPaints.has(color.toLowerCase())
    ? color.toLowerCase()
    : 'white';

  try {
    const imageBase64 = await getVehicleImage({
      make: make.trim(),
      model: model.trim(),
      trim: trim.trim(),
      year: modelYear,
      color: paintDescription,
    });
    return res.json({ imageBase64 });
  } catch (error) {
    console.error('Failed to fetch vehicle preview image:', error);
    return next(error);
  }
});

router.get("/", async (req, res) => {
  try {
    const rawYear = req.query.year;
    const make = typeof req.query.make === 'string' ? req.query.make.trim() : '';
    const model = typeof req.query.model === 'string' ? req.query.model.trim() : '';

    if (rawYear === undefined) {
      if (make || model) {
        return res.status(400).json({ error: 'year is required when filtering by make or model' });
      }

      const years = await db.any(
        `SELECT DISTINCT year
         FROM "Vehicles"
         WHERE year IS NOT NULL
         ORDER BY year DESC`
      );
      return res.json(years.map(row => Number(row.year)));
    }

    const year = Number(rawYear);
    if (!Number.isInteger(year)) {
      return res.status(400).json({ error: 'year must be an integer' });
    }
    if (model && !make) {
      return res.status(400).json({ error: 'make is required when filtering by model' });
    }

    if (make && model) {
      const trims = await db.any(
        `SELECT MIN(BTRIM(trim)) AS model_trim
         FROM "Vehicles"
         WHERE year = $1
           AND LOWER(BTRIM(make)) = LOWER($2)
           AND LOWER(BTRIM(model)) = LOWER($3)
           AND NULLIF(BTRIM(trim), '') IS NOT NULL
         GROUP BY LOWER(BTRIM(trim))
         ORDER BY MIN(BTRIM(trim))`,
        [year, make, model]
      );
      return res.json(trims.map(row => ({
        make,
        model,
        model_trim: row.model_trim,
        model_year: year,
      })));
    }

    if (make) {
      const models = await db.any(
        `SELECT MIN(BTRIM(model)) AS model
         FROM "Vehicles"
         WHERE year = $1
           AND LOWER(BTRIM(make)) = LOWER($2)
           AND NULLIF(BTRIM(model), '') IS NOT NULL
         GROUP BY LOWER(BTRIM(model))
         ORDER BY MIN(BTRIM(model))`,
        [year, make]
      );
      return res.json(models.map(row => ({
        make,
        model: row.model,
        model_trim: null,
        model_year: year,
      })));
    }

    const makes = await db.any(
      `SELECT MIN(BTRIM(make)) AS make
       FROM "Vehicles"
       WHERE year = $1
         AND NULLIF(BTRIM(make), '') IS NOT NULL
       GROUP BY LOWER(BTRIM(make))
       ORDER BY MIN(BTRIM(make))`,
      [year]
    );
    return res.json(makes.map(row => ({
      make: row.make,
      model: null,
      model_trim: null,
      model_year: year,
    })));
  } catch (error) {
    console.error("Error in vehicle route:", error);
    return res.status(500).json({ error: "Failed to fetch vehicles from database" });
  }
});

/* Get car by VIN */
router.get("/vin", async (req, res) => {
  const { vin } = req.params;

  const r = await fetch(
    `https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/${vin}?format=json`
  );
  const data = await r.json();

  return res.json(data);
});

router.put('/:id', async (req, res, next) => {
    try {
        const { make, model, year } = req.body;
        const updated = await db.one(
            `UPDATE "Vehicles" SET make = $1, model = $2, year = $3
            WHERE vehicle_id = $4 RETURNING *`,
            [make, model, year, req.params.id]
        );
        res.status(201).json({ vehicle: updated });
    } catch (err) {
        next(err);
    }
});

/* POST /api/vehicle - Save vehicle information */
router.post("/", async (req, res, next) => {
  try {
    const { vin, make, model, trim, year, color } = req.body;


    if (!vin && (!make || !model || !year || !trim)) {
      return res.status(400).json({ error: "Either VIN or make/model/year is required" });
    }

    const supportedPaints = new Set(['white', 'black', 'silver', 'gray', 'blue', 'red']);
    const paintDescription = typeof color === 'string' && supportedPaints.has(color.toLowerCase())
      ? color.toLowerCase()
      : 'white';

    // If VIN provided, decode it to get vehicle details
    let vehicleDetails = { make, model, year, trim, color: paintDescription };
    if (vin) {
      try {
        const vinResponse = await fetchFn(`https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/${vin}?format=json`);
        const vinData = await vinResponse.json();

        // console.log(vinData);


        if (vinData && vinData.Results && vinData.Results.length > 0) {
          console.log(make);
          console.log(model);
          console.log(year);
          // console.log(trim);
          vehicleDetails = {
            vin: vin,
            make: vinData.Results[0].Make || make,
            model: vinData.Results[0].Model || model,
            year: vinData.Results[0].ModelYear || year,
            trim: vinData.Results[0].Trim || trim,
            color: paintDescription,
            // ...vinData.Results[0]
          };
        }
      } catch (vinErr) {
        console.warn('Failed to decode VIN from NHTSA API:', vinErr.message);
      }
    }


    let imageBase64 = null;
    try {
      imageBase64 = await getVehicleImage({
        ...vehicleDetails,
        year: vehicleDetails.year,
      });
    } catch (imgErr) {
      console.warn('Failed to fetch image from Imagin Studio:', imgErr.message);
    }

    res.status(201).json({ vehicle: vehicleDetails, imageBase64: imageBase64 });
  } catch (err) {
    next(err);
  }
});

/* DELETE /api/vehicles/:id */
router.delete('/:id', async (req, res, next) => {
    try {
        await db.none('DELETE FROM "Vehicles" WHERE vehicle_id = $1', [req.params.id]);
        res.status(204).send(); // 204 - request sucess has no body
    } catch (err) {
        next(err);
    }
});

module.exports = router;