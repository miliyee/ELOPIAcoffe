import mongoose from 'mongoose';

export interface IWaiterNotification {
  orderId: string;
  orderNumber: string;
  tableNumber?: string;
  waiterId: string;
  tableId?: string;
  items: any[];
  status: 'pending' | 'accepted' | 'dismissed';
  createdAt: Date;
  acknowledgedAt?: Date;
  updatedAt?: Date;
}

const waiterNotificationSchema = new mongoose.Schema<IWaiterNotification>(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    orderNumber: { type: String, required: true },
    tableNumber: String,
    waiterId: { type: String, required: true, index: true },
    tableId: String,
    items: { type: [mongoose.Schema.Types.Mixed], default: [] },
    status: { 
      type: String, 
      enum: ['pending', 'accepted', 'dismissed'], 
      default: 'pending',
      index: true 
    },
    acknowledgedAt: Date,
  },
  {
    timestamps: true,
    collection: 'waiternotifications'
  }
);

// Compound index for efficient queries
waiterNotificationSchema.index({ waiterId: 1, status: 1 });
waiterNotificationSchema.index({ orderId: 1 });

const WaiterNotification = mongoose.model<IWaiterNotification>('WaiterNotification', waiterNotificationSchema);

export default WaiterNotification;
