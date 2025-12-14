import mongoose, { Document, Schema, Types } from 'mongoose';
import bcrypt from 'bcryptjs';

export type ItemStatus = 'found' | 'claimed' | 'verified' | 'returned' | 'discarded';

export const STATUS_TRANSITIONS: Record<ItemStatus, ItemStatus[]> = {
  found: ['claimed'],
  claimed: ['verified'],
  verified: ['returned', 'discarded'],
  returned: [],
  discarded: [],
};

export const TERMINAL_STATUSES: ItemStatus[] = ['returned', 'discarded'];

export interface IItem extends Document {
  title: string;
  description: string;
  categoryId: Types.ObjectId;
  
  // Immutable fields
  reporterId: Types.ObjectId;
  submissionTime: Date;
  location: string;
  originalImages: string[];
  
  // Mutable fields
  status: ItemStatus;
  claimantId?: Types.ObjectId;
  securityQuestion?: string;
  securityAnswerHash?: string;
  
  createdAt: Date;
  updatedAt: Date;
  
  setSecurityAnswer(answer: string): Promise<void>;
  verifySecurityAnswer(answer: string): Promise<boolean>;
}

const itemSchema = new Schema<IItem>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    
    // Immutable fields
    reporterId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    submissionTime: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      immutable: true,
    },
    originalImages: {
      type: [String],
      default: [],
      immutable: true,
    },
    
    // Mutable fields
    status: {
      type: String,
      enum: ['found', 'claimed', 'verified', 'returned', 'discarded'],
      default: 'found',
    },
    claimantId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    securityQuestion: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    securityAnswerHash: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
itemSchema.index({ categoryId: 1 });
itemSchema.index({ reporterId: 1 });
itemSchema.index({ status: 1 });
itemSchema.index({ submissionTime: -1 });
itemSchema.index({ title: 'text', description: 'text' });

// Set security answer (hashed)
itemSchema.methods.setSecurityAnswer = async function(answer: string): Promise<void> {
  const salt = await bcrypt.genSalt(10);
  this.securityAnswerHash = await bcrypt.hash(answer.toLowerCase().trim(), salt);
  await this.save();
};

// Verify security answer
itemSchema.methods.verifySecurityAnswer = async function(answer: string): Promise<boolean> {
  if (!this.securityAnswerHash) return false;
  return bcrypt.compare(answer.toLowerCase().trim(), this.securityAnswerHash);
};

export const Item = mongoose.models.Item || mongoose.model<IItem>('Item', itemSchema);

