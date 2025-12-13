import mongoose, { Schema, Model, Document } from "mongoose";

interface IClaimAttempt {
  userId: mongoose.Types.ObjectId;
  answer: string;
  timestamp: Date;
  approved: boolean;
}

export interface IItem extends Document {
  type: "lost" | "found";
  title: string;
  description: string;
  category: string;
  images: string[];
  location: string;
  date: Date;
  reportedBy: mongoose.Types.ObjectId;
  status: "active" | "claimed" | "resolved";
  verificationQuestion?: string;
  verificationAnswer?: string;
  claimAttempts: IClaimAttempt[];
  createdAt: Date;
}

const ClaimAttemptSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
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
    enum: ["lost", "found"],
    required: [true, "Type is required"],
    index: true,
  },
  title: {
    type: String,
    required: [true, "Title is required"],
    index: "text",
  },
  description: {
    type: String,
    required: [true, "Description is required"],
    index: "text",
  },
  category: {
    type: String,
    required: [true, "Category is required"],
    index: true,
  },
  images: {
    type: [String],
    default: [],
  },
  location: {
    type: String,
    required: [true, "Location is required"],
  },
  date: {
    type: Date,
    required: [true, "Date is required"],
  },
  reportedBy: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ["active", "claimed", "resolved"],
    default: "active",
    index: true,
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
    index: true,
  },
});

// Compound indexes for common query patterns
ItemSchema.index({ status: 1, createdAt: -1 });
ItemSchema.index({ status: 1, type: 1, createdAt: -1 });
ItemSchema.index({ status: 1, category: 1, createdAt: -1 });
ItemSchema.index({ reportedBy: 1, createdAt: -1 });

const Item: Model<IItem> =
  mongoose.models.Item || mongoose.model<IItem>("Item", ItemSchema);

export default Item;
