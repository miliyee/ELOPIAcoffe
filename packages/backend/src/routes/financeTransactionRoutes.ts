import express, { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/errorHandler';
import FinanceTransaction from '../models/FinanceTransaction';

const router = express.Router();

// Rate limiter
const transactionsLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  message: {
    success: false,
    error: 'Too many requests',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use('/', transactionsLimiter);

/**
 * GET /api/finance-transactions
 * Get all finance transactions
 */
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  console.log('[FINANCE] 🔥 GET all transactions');
  
  const transactions = await FinanceTransaction.find()
    .sort({ date: -1 }) // Newest first
    .lean();
  
  console.log('[FINANCE] 📊 Found', transactions.length, 'transactions');
  
  res.json({
    success: true,
    data: transactions,
    count: transactions.length,
  });
}));

/**
 * POST /api/finance-transactions
 * Create a new transaction
 */
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const transactionData = req.body;
  
  console.log('[FINANCE] 🔥🔥🔥 POST - Creating NEW transaction:', transactionData);
  
  // Check for duplicate by ID
  if (transactionData.id) {
    const existing = await FinanceTransaction.findOne({ id: transactionData.id });
    if (existing) {
      console.log('[FINANCE] ⚠️ Duplicate transaction detected:', transactionData.id);
      return res.json({
        success: true,
        data: existing,
        message: 'Transaction already exists',
      });
    }
  }
  
  // Create new transaction
  const newTransaction = await FinanceTransaction.create(transactionData);
  
  console.log('[FINANCE] ✅ Transaction created:', newTransaction._id);
  
  // Count total transactions
  const totalCount = await FinanceTransaction.countDocuments();
  console.log('[FINANCE] 📊 Total transactions in DB:', totalCount);
  
  res.status(201).json({
    success: true,
    data: newTransaction,
  });
}));

/**
 * DELETE /api/finance-transactions/:id
 * Delete a transaction
 */
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  console.log('[FINANCE] 🗑️ DELETE transaction:', id);
  
  // Try deleting by MongoDB _id OR by custom id field
  const deleted = await FinanceTransaction.findOneAndDelete({
    $or: [
      { _id: id },
      { id: id }
    ]
  });
  
  if (!deleted) {
    console.log('[FINANCE] ⚠️ Transaction not found (already deleted or never existed):', id);
    return res.status(404).json({
      success: false,
      error: 'Transaction not found',
      message: 'Transaction does not exist or was already deleted',
    });
  }
  
  const remainingCount = await FinanceTransaction.countDocuments();
  console.log('[FINANCE] ✅ Transaction deleted. Remaining:', remainingCount);
  
  res.json({
    success: true,
    message: 'Transaction deleted successfully',
  });
}));

/**
 * DELETE /api/finance-transactions
 * Delete ALL transactions (for reset)
 */
router.delete('/', asyncHandler(async (req: Request, res: Response) => {
  console.log('[FINANCE] 🔥🔥🔥 DELETE ALL transactions (bulk delete)');
  
  const countBefore = await FinanceTransaction.countDocuments();
  console.log('[FINANCE] 📊 Transactions before delete:', countBefore);
  
  const result = await FinanceTransaction.deleteMany({});
  
  console.log('[FINANCE] ✅ Deleted', result.deletedCount, 'transactions');
  
  res.json({
    success: true,
    message: `Deleted ${result.deletedCount} transactions`,
    deletedCount: result.deletedCount,
  });
}));

/**
 * POST /api/finance-transactions/bulk-delete
 * Alternative bulk delete endpoint (POST for compatibility)
 */
router.post('/bulk-delete', asyncHandler(async (req: Request, res: Response) => {
  console.log('[FINANCE] 🔥🔥🔥 POST bulk-delete - Deleting ALL transactions');
  
  const countBefore = await FinanceTransaction.countDocuments();
  console.log('[FINANCE] 📊 Transactions before delete:', countBefore);
  
  const result = await FinanceTransaction.deleteMany({});
  
  console.log('[FINANCE] ✅ Deleted', result.deletedCount, 'transactions');
  
  res.json({
    success: true,
    message: `Deleted ${result.deletedCount} transactions`,
    deletedCount: result.deletedCount,
  });
}));

/**
 * POST /api/finance-transactions/clear-all
 * Alternative endpoint name for clearing all transactions
 */
router.post('/clear-all', asyncHandler(async (req: Request, res: Response) => {
  console.log('[FINANCE] 🔥🔥🔥 POST clear-all - Clearing ALL transactions');
  
  const countBefore = await FinanceTransaction.countDocuments();
  console.log('[FINANCE] 📊 Transactions before clear:', countBefore);
  
  const result = await FinanceTransaction.deleteMany({});
  
  console.log('[FINANCE] ✅ Cleared', result.deletedCount, 'transactions');
  
  res.json({
    success: true,
    message: `Cleared ${result.deletedCount} transactions`,
    deletedCount: result.deletedCount,
  });
}));

export default router;
