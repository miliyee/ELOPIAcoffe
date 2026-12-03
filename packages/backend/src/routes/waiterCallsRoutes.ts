import express, { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/errorHandler';

const router = express.Router();

// In-memory store for waiter calls (until MongoDB is set up)
let waiterCalls: any[] = [];
let callIdCounter = 1;

// Rate limiter specifically for waiter-calls endpoint
// Allow 120 requests per minute per IP (2 requests per second - generous for 3s polling)
const waiterCallsLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120, // 120 requests per minute (handles multiple waiters polling)
  message: {
    success: false,
    error: 'Too many requests. Please slow down polling.',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  skipSuccessfulRequests: false, // Count all requests
  skipFailedRequests: false, // Count failed requests too
});

// Apply rate limiter to GET endpoint (most frequently called)
router.use('/', waiterCallsLimiter);

/**
 * GET /api/waiter-calls
 * Get all waiter calls
 */
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  console.log('[WAITER-CALLS] GET - Returning', waiterCalls.length, 'calls');
  res.json({
    success: true,
    data: waiterCalls,
  });
}));

/**
 * POST /api/waiter-calls
 * Create a new waiter call
 */
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const { id, tableId, tableNumber, status, timestamp, assignedWaiterId } = req.body;
  
  console.log('[WAITER-CALLS] POST - New call:', { tableId, tableNumber, assignedWaiterId });
  
  const newCall = {
    _id: `call-${callIdCounter++}`,
    id: id || `call-${Date.now()}`,
    tableId,
    tableNumber,
    status: status || 'pending',
    timestamp: timestamp || new Date().toLocaleTimeString(),
    createdAt: new Date(),
    ...(assignedWaiterId && { assignedWaiterId }),
  };
  
  waiterCalls.push(newCall);
  
  console.log('[WAITER-CALLS] ✅ Call created:', newCall._id);
  
  res.status(201).json({
    success: true,
    data: newCall,
  });
}));

/**
 * PUT /api/waiter-calls/:id
 * Update waiter call status (e.g., accept call)
 */
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, acceptedAt } = req.body;
  
  console.log('[WAITER-CALLS] PUT - Update call:', id, { status });
  
  const callIndex = waiterCalls.findIndex(c => c._id === id || c.id === id);
  
  if (callIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'Call not found',
    });
  }
  
  waiterCalls[callIndex] = {
    ...waiterCalls[callIndex],
    status: status || waiterCalls[callIndex].status,
    ...(acceptedAt && { acceptedAt }),
    updatedAt: new Date(),
  };
  
  console.log('[WAITER-CALLS] ✅ Call updated:', waiterCalls[callIndex]._id);
  
  res.json({
    success: true,
    data: waiterCalls[callIndex],
  });
}));

/**
 * DELETE /api/waiter-calls/:id
 * Delete a waiter call
 */
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  console.log('[WAITER-CALLS] DELETE - Remove call:', id);
  
  const initialLength = waiterCalls.length;
  waiterCalls = waiterCalls.filter(c => c._id !== id && c.id !== id);
  
  if (waiterCalls.length === initialLength) {
    return res.status(404).json({
      success: false,
      error: 'Call not found',
    });
  }
  
  console.log('[WAITER-CALLS] ✅ Call deleted. Remaining calls:', waiterCalls.length);
  
  res.json({
    success: true,
    message: 'Call deleted successfully',
  });
}));

export default router;
