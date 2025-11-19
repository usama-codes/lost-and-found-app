import mongoose, { Schema, Model, Document } from 'mongoose';

interface IClaimAttempt {
  userId: mongoose.Types.ObjectId;
  answer: string;
  timestamp: Date;
  approved: boolean;
}

export interface IItem extends Document {
  type: 'lost' | 'found';
  title: string;
  description: string;
  category: string;
  images: string[];
  location: string;
  date: Date;
  reportedBy: mongoose.Types.ObjectId;
  status: 'active' | 'claimed' | 'resolved';
  verificationQuestion?: string;
  verificationAnswer?: string;
  claimAttempts: IClaimAttempt[];
  createdAt: Date;
}

const ClaimAttemptSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  answer: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  approved: {
    type: Boolean,
    default: false,
  },
});

const ItemSchema = new Schema<IItem>({
  type: {
    type: String,
    enum: ['lost', 'found'],
    required: [true, 'Type is required'],
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
  },
  images: {
    type: [String],
    default: [],
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
  },
  reportedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'claimed', 'resolved'],
    default: 'active',
  },
  verificationQuestion: {
    type: String,
  },
  verificationAnswer: {
    type: String,
  },
  claimAttempts: {
    type: [ClaimAttemptSchema],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Item: Model<IItem> = mongoose.models.Item || mongoose.model<IItem>('Item', ItemSchema);

export default Item;

