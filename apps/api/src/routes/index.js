import { Router } from 'express';
import healthCheck from './health-check.js';
import flightsRouter from './flights.js';

const router = Router();

export default () => {
    router.get('/health', healthCheck);
    router.use('/flights', flightsRouter);

    return router;
};