const express = require('express');
const { getUniversalServices } = require('../utils/estimationService');

const router = express.Router();

router.get('/universal', async (req, res) => {
  try {
    const services = await getUniversalServices();
    res.json({ services });
  } catch (error) {
    console.error('Error fetching public universal services:', error);
    res.status(500).json({ error: 'Failed to fetch universal services' });
  }
});

module.exports = router;
