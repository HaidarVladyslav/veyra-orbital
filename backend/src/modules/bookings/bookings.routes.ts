import { Router } from 'express';
import { parse } from '../../lib/validation.js';
import { bookingReferenceSchema, bookingRequestSchema, guestDetailsStepSchema } from './bookings.schemas.js';
import type { BookingsService } from './bookings.service.js';

export function createBookingsRouter(bookings: BookingsService): Router {
  const router = Router();

  // Step 3 — validate guest details on their own (no DB access) before moving on.
  router.post('/validate/guest-details', (req, res) => {
    parse(guestDetailsStepSchema, req.body);
    res.json({ data: { valid: true } });
  });

  // Step 4 — full validation + price summary for the confirmation screen. Nothing is saved.
  router.post('/quote', async (req, res) => {
    const request = parse(bookingRequestSchema, req.body);
    res.json({ data: await bookings.quote(request) });
  });

  // Step 4 — submit. Re-validates everything and saves the booking.
  router.post('/', async (req, res) => {
    const request = parse(bookingRequestSchema, req.body);
    const booking = await bookings.create(request);
    res.status(201).location(`${req.baseUrl}/${booking.reference}`).json({ data: booking });
  });

  router.get('/:reference', async (req, res) => {
    const reference = parse(bookingReferenceSchema, req.params.reference);
    res.json({ data: await bookings.getByReference(reference) });
  });

  return router;
}
