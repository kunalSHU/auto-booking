/**
 * Centralized Estimation Service
 * Handles batching, AI calls, database operations, and logging
 * Used by both real-time and overnight estimation flows
 */

const db = require('../db');
const { getGeminiBulkEstimates } = require('./geminiEstimator');
const { getMockBulkEstimates } = require('./mockEstimator');

// Track rate limiting to add longer cooldowns after 429 errors
let lastRateLimitTime = null;
const RATE_LIMIT_COOLDOWN_MS = 1000; // 2 seconds cooldown after hitting 429

const CONFIG = {
  BATCH_SIZE: 10,  // Reduced to 10 for Gemini free tier (5 requests/minute) - allows ~2 mins per vehicle
  MARGIN: 10,
  REGION: 'Ontario, Canada',
  MAX_RETRIES: 1,
  RETRY_DELAY_MS: 15000, // 15 seconds between batches (5 requests/minute = 1 every 12s)
};

/**
 * Log estimation attempt for auditing
 */
async function logEstimation(vehicleId, serviceId, method, batchNum, totalBatches, status, errorMessage = null, retryCount = 0) {
  try {
    await db.none(
      `INSERT INTO "EstimationLogs" (vehicle_id, service_id, estimation_method, batch_number, total_batches, status, error_message, retry_count, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
      [vehicleId, serviceId, method, batchNum, totalBatches, status, errorMessage, retryCount]
    );
  } catch (err) {
    console.error(`Failed to log estimation: ${err.message}`);
  }
}

/**
 * Get next batch of missing services for a vehicle (fresh query each time)
 * This prevents skipped services by fetching fresh from DB each call
 * Returns array of {service_id, name} - limited to BATCH_SIZE
 */
async function getNextMissingServicesBatch(vehicleId) {
  try {
    const missing = await db.any(
      `SELECT s.service_id, s.name
       FROM "Services" s
       WHERE s.service_active = true
         AND s.service_id NOT IN (
           SELECT se.service_id
           FROM "ServiceEstimates" se
           WHERE se.vehicle_id = $1 AND se.region = $2
         )
       ORDER BY s.service_id ASC
       LIMIT $3`,
      [vehicleId, CONFIG.REGION, CONFIG.BATCH_SIZE]
    );
    return missing;
  } catch (err) {
    console.error(`Error getting next missing services: ${err.message}`);
    throw err;
  }
}

/**
 * Batch services intelligently
 * If <= 35 (BATCH_SIZE + MARGIN): 1 batch
 * If > 35: ceil(count / BATCH_SIZE) batches
 */
function createBatches(services) {
  const threshold = CONFIG.BATCH_SIZE + CONFIG.MARGIN;

  if (services.length <= threshold) {
    return [services];
  }

  const batchCount = Math.ceil(services.length / CONFIG.BATCH_SIZE);
  const batches = [];

  for (let i = 0; i < batchCount; i++) {
    const start = i * CONFIG.BATCH_SIZE;
    const end = Math.min(start + CONFIG.BATCH_SIZE, services.length);
    batches.push(services.slice(start, end));
  }

  return batches;
}

/**
 * Call AI to estimate prices for a batch of services
 * Includes retry logic and rate limit cooldown handling
 */
async function estimateWithAI(year, make, model, trim, serviceNames, batchNum, totalBatches, vehicleId, method) {
  // Check if we're in rate limit cooldown
  if (lastRateLimitTime) {
    const timeSinceLimit = Date.now() - lastRateLimitTime;
    if (timeSinceLimit < RATE_LIMIT_COOLDOWN_MS) {
      const remainingWait = RATE_LIMIT_COOLDOWN_MS - timeSinceLimit;
      console.log(`⏳ [${method}] Rate limit cooldown active. Waiting ${Math.ceil(remainingWait / 1000)}s more...`);
      await new Promise(r => setTimeout(r, remainingWait));
      lastRateLimitTime = null; // Reset after cooldown
    }
  }

  let retryCount = 0;

  while (retryCount <= CONFIG.MAX_RETRIES) {
    try {
      console.log(`📡 [${method}] Batch ${batchNum}/${totalBatches}: Requesting AI estimates for ${serviceNames.length} services (Attempt ${retryCount + 1})`);

      const results = await getMockBulkEstimates(year, make, model, trim, serviceNames);

      if (!results || !Array.isArray(results) || results.length === 0) {
        throw new Error('AI returned no results');
      }

      console.log(`✅ [${method}] Batch ${batchNum}/${totalBatches}: Received ${results.length} estimates`);

      // Log success
      await logEstimation(vehicleId, null, method, batchNum, totalBatches, 'completed', null, retryCount);

      return results;
    } catch (err) {
      const errorMsg = err.message || '';
      const isRateLimit = errorMsg.includes('429') || errorMsg.includes('quota') || errorMsg.includes('Rate limited');

      if (isRateLimit) {
        // Record rate limit hit for cooldown
        lastRateLimitTime = Date.now();
        console.error(`❌ [${method}] Batch ${batchNum}/${totalBatches}: RATE LIMITED (429) - activating ${RATE_LIMIT_COOLDOWN_MS / 1000}s cooldown`);

        // Log final failure on rate limit (don't retry)
        await logEstimation(vehicleId, null, method, batchNum, totalBatches, 'failed', 'Rate limited (429)', retryCount);
        return null;
      }

      retryCount++;
      console.error(`❌ [${method}] Batch ${batchNum}/${totalBatches}: Attempt ${retryCount} failed - ${err.message}`);

      if (retryCount > CONFIG.MAX_RETRIES) {
        // Log final failure
        await logEstimation(vehicleId, null, method, batchNum, totalBatches, 'failed', err.message, retryCount);
        return null; // Return null to signal failure
      }

      // Wait before retrying
      await new Promise(r => setTimeout(r, CONFIG.RETRY_DELAY_MS));
    }
  }
}

/**
 * Save estimates to database
 * Returns count of successfully saved estimates
 */
async function saveEstimates(vehicleId, serviceMap, aiResults, method) {
  let savedCount = 0;

  for (const result of aiResults) {
    try {
      const serviceName = result.service_name.toLowerCase();
      const serviceId = serviceMap[serviceName];

      if (!serviceId) {
        console.warn(`⚠️  Service not found: ${result.service_name}`);
        continue;
      }

      const laborCost = parseFloat(result.labor_cost) || 0;
      const partsCost = parseFloat(result.parts_cost) || 0;
      const priceMin = parseFloat(result.price_min) || 0;
      const priceMax = parseFloat(result.price_max) || 0;
      const totalPrice = laborCost + partsCost;

      await db.none(
        `INSERT INTO "ServiceEstimates"
          (service_id, vehicle_id, region, estimation_status, estimation_method, labor_cost, parts_cost, price_min, price_max, total_price, created_at, updated_at)
         VALUES ($1, $2, $3, 'completed', $4, $5, $6, $7, $8, $9, NOW(), NOW())
         ON CONFLICT (vehicle_id, service_id, region) DO UPDATE SET
           estimation_status = EXCLUDED.estimation_status,
           estimation_method = EXCLUDED.estimation_method,
           labor_cost = EXCLUDED.labor_cost,
           parts_cost = EXCLUDED.parts_cost,
           price_min = EXCLUDED.price_min,
           price_max = EXCLUDED.price_max,
           total_price = EXCLUDED.total_price,
           updated_at = NOW()
         WHERE "ServiceEstimates".manual_checked = false`,
        [serviceId, vehicleId, CONFIG.REGION, method, laborCost, partsCost, priceMin, priceMax, totalPrice]
      );

      savedCount++;
    } catch (err) {
      console.error(`Error saving estimate for ${result.service_name}: ${err.message}`);
    }
  }

  return savedCount;
}

/**
 * Get universal prices for a vehicle without consulting the master estimate list.
 */
async function getUniversalPricesForVehicle(vehicleId) {
  try {
    const prices = await db.any(
      `WITH vehicle_categories AS (
         SELECT DISTINCT m.category
         FROM "Vehicles" v
         JOIN "UniversalVehicleTypeMappings" m
           ON LOWER(BTRIM(m.make)) = LOWER(BTRIM(v.make))
          AND LOWER(BTRIM(m.model)) = LOWER(BTRIM(v.model))
         WHERE v.vehicle_id = $1
       ),
       matched_specific_prices AS (
         SELECT p.universal_price_id,
                p.service_name,
                COUNT(DISTINCT vc.category) AS matched_category_count
         FROM "UniversalServicePrices" p
         JOIN "UniversalServicePriceVehicleTypes" pvt
           ON pvt.universal_price_id = p.universal_price_id
         JOIN vehicle_categories vc ON vc.category = pvt.vehicle_category
         WHERE p.region = $2
         GROUP BY p.universal_price_id, p.service_name
       ),
       unique_specific_prices AS (
         SELECT service_name, MIN(universal_price_id) AS universal_price_id
         FROM matched_specific_prices
         GROUP BY service_name
         HAVING COUNT(*) = 1
            AND MAX(matched_category_count) = (SELECT COUNT(*) FROM vehicle_categories)
       )
       SELECT services.service_name AS name,
              CASE
                WHEN specific.universal_price_id IS NOT NULL THEN
                  COALESCE(
                    NULLIF(BTRIM(specific.total_price), ''),
                    NULLIF(BTRIM(specific.recommended_price), '')
                  )
                ELSE
                  COALESCE(
                    NULLIF(BTRIM(any_price.total_price), ''),
                    NULLIF(BTRIM(any_price.recommended_price), '')
                  )
              END AS display_price
       FROM (
         SELECT DISTINCT service_name
         FROM "UniversalServicePrices"
         WHERE region = $2
       ) services
       LEFT JOIN unique_specific_prices usp
         ON usp.service_name = services.service_name
       LEFT JOIN "UniversalServicePrices" specific
         ON specific.universal_price_id = usp.universal_price_id
       LEFT JOIN LATERAL (
         SELECT p.total_price, p.recommended_price
         FROM "UniversalServicePrices" p
         WHERE p.service_name = services.service_name
           AND p.vehicle_variation = 'Any'
           AND p.region = $2
         LIMIT 1
       ) any_price ON TRUE
       ORDER BY services.service_name ASC`,
      [vehicleId, CONFIG.REGION]
    );

    const result = {};
    prices.forEach(price => {
      const displayPrice = price.display_price && price.display_price.toLowerCase() !== 'custom quote'
        ? price.display_price
        : null;
      result[price.name] = displayPrice;
    });

    return result;
  } catch (err) {
    console.error(`Error getting universal vehicle prices: ${err.message}`);
    throw err;
  }
}

/**
 * Get the service catalog defined by the universal price sheet.
 */
async function getUniversalServices() {
  try {
    return await db.any(
      `SELECT MIN(universal_price_id) AS id,
              service_category AS cat,
              service_name AS name,
              COALESCE(MAX(NULLIF(BTRIM(s.description), '')), '') AS "desc",
              CASE
                WHEN MIN(NULLIF(SUBSTRING(p.recommended_price FROM '([0-9]+(?:\\.[0-9]+)?)'), '')::numeric) IS NULL
                  THEN ''::text
                ELSE 'from ' || CHR(36) || TO_CHAR(
                  MIN(NULLIF(SUBSTRING(p.recommended_price FROM '([0-9]+(?:\\.[0-9]+)?)'), '')::numeric),
                  'FM999999990.00'
                )
              END AS time
       FROM "UniversalServicePrices" p
       LEFT JOIN "Services" s
         ON LOWER(BTRIM(s.name)) = LOWER(BTRIM(p.service_name))
        AND s.service_active = true
       WHERE p.region = $1
       GROUP BY p.service_category, p.service_name
       ORDER BY MIN(p.universal_price_id)`,
      [CONFIG.REGION]
    );
  } catch (err) {
    console.error(`Error getting universal service list: ${err.message}`);
    throw err;
  }
}

/**
 * Main overnight estimation flow
 * Called from estimate_services.sh
 */
async function estimateForVehicleOvernight(vehicleId, year, make, model, trim) {
  try {
    console.log(`🌙 [OVERNIGHT] Starting estimation for vehicle ${vehicleId} (${year} ${make} ${model} ${trim})`);

    let batchNum = 0;
    let totalSaved = 0;

    // Keep fetching next batch until none left
    while (true) {
      // Fetch fresh batch from DB
      const batch = await getNextMissingServicesBatch(vehicleId);

      if (batch.length === 0) {
        console.log(`✅ [OVERNIGHT] All services estimated for vehicle ${vehicleId}`);
        break;
      }

      batchNum++;
      console.log(`📋 [OVERNIGHT] Batch ${batchNum}: Found ${batch.length} missing services`);

      // Create service name to ID map for this batch
      const serviceMap = {};
      batch.forEach(s => {
        serviceMap[s.name.toLowerCase()] = s.service_id;
      });

      const serviceNames = batch.map(s => s.name);
      const aiResults = await estimateWithAI(year, make, model, trim, serviceNames, batchNum, '?', vehicleId, 'overnight');

      if (aiResults) {
        const savedCount = await saveEstimates(vehicleId, serviceMap, aiResults, 'overnight');
        totalSaved += savedCount;
        console.log(`💾 [OVERNIGHT] Batch ${batchNum}: Saved ${savedCount}/${batch.length} estimates`);
      } else {
        console.error(`⚠️  [OVERNIGHT] Batch ${batchNum}: Failed to get AI results, skipping batch`);
      }

      // Rate limiting between batches
      await new Promise(r => setTimeout(r, 1000));
    }

    console.log(`✅ [OVERNIGHT] Estimation complete for vehicle ${vehicleId}. Saved ${totalSaved} estimates in ${batchNum} batch(es)`);
    return { processed: totalSaved, saved: totalSaved };
  } catch (err) {
    console.error(`❌ [OVERNIGHT] Error in overnight estimation: ${err.message}`);
    throw err;
  }
}

module.exports = {
  estimateForVehicleOvernight,
  getUniversalPricesForVehicle,
  getUniversalServices,
  CONFIG,
};
