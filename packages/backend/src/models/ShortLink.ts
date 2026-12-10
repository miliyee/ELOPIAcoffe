import mongoose, { Document, Schema } from 'mongoose';

export interface IShortLink extends Document {
  shortCode: string;
  originalUrl: string;
  type: 'table' | 'menu';
  tableId?: string;
  expiresAt: Date;
  createdAt: Date;
}

const ShortLinkSchema = new Schema<IShortLink>({
  shortCode: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  originalUrl: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['table', 'menu'],
    required: true,
  },
  tableId: String,
  expiresAt: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for auto-expiry
ShortLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model<IShortLink>('ShortLink', ShortLinkSchema);
