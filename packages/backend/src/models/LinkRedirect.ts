import mongoose, { Document, Schema } from 'mongoose';

export interface ILinkRedirect extends Document {
  linkId: string;
  targetUrl: string;
  type: 'table' | 'menu';
  tableId?: string;
  tableNumber?: string;
  createdAt: Date;
}

const LinkRedirectSchema = new Schema<ILinkRedirect>({
  linkId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  targetUrl: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['table', 'menu'],
    required: true,
  },
  tableId: String,
  tableNumber: String,
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 2592000, // Auto-delete after 30 days
  },
});

export default mongoose.model<ILinkRedirect>('LinkRedirect', LinkRedirectSchema);
