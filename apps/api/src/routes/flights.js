import express from 'express';
import logger from '../utils/logger.js';
import { getSimulatedFlights } from '../utils/simulator.js';
import { getLiveFlights } from '../utils/flightFetcher.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    // Extract viewport bounds if sent by frontend
    const bounds = {
      lamin: req.query.lamin,
      lomin: req.query.lomin,
      lamax: req.query.lamax,
      lomax: req.query.lomax
    };
    
    const liveFlights = await getLiveFlights(bounds.lamin ? bounds : null);
    const simulated = getSimulatedFlights();
    
    if (!liveFlights || liveFlights.length === 0) {
      logger.warn('No live flight data returned. Returning simulated flights only.');
      return res.json({
        flights: simulated,
        cached: false,
        timestamp: Date.now()
      });
    }
    
    // Combine live and simulated flight lists
    return res.json({
      flights: [...liveFlights, ...simulated],
      cached: false,
      timestamp: Date.now()
    });
  } catch (error) {
    logger.error(`Error in flights route: ${error.message}`);
    const simulated = getSimulatedFlights();
    return res.json({
      flights: simulated,
      cached: false,
      timestamp: Date.now(),
      error: error.message
    });
  }
});

export default router;