import mongoose from 'mongoose';

export interface IFinanceTransaction {
  id: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  amountBeforeVat?: number;
  vatAmount?: number;
  vatRate?: number;
  description?: string;
  orderId?: string;
  status: 'pending' | 'completed' | 'failed';
  paymentMethod?: string;
  transactionId?: string;
  date: Date;
  waiterName?: string;
  waiterId?: string;
}

const financeTransactionSchema = new mongoose.Schema<IFinanceTransaction>(
  {
    id: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['income', 'expense'], required: true, index: true },
    category: { type: String, required: true },
    amount: { type: Number, required: true },
    amountBeforeVat: Number,
    vatAmount: Number,
    vatRate: Number,
    description: String,
    orderId: { type: String, index: true },
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed', index: true },
    paymentMethod: String,
    transactionId: String,
    date: { type: Date, default: Date.now, index: true },
    waiterName: String,
    waiterId: String,
  },
  {
    timestamps: true,
    collection: 'financetransactions'
  }
);

// Compound indexes for efficient queries
financeTransactionSchema.index({ type: 1, status: 1 });
financeTransactionSchema.index({ date: -1 });
financeTransactionSchema.index({ orderId: 1 });

const FinanceTransaction = mongoose.model<IFinanceTransaction>('FinanceTransaction', financeTransactionSchema);

export default FinanceTransaction;
