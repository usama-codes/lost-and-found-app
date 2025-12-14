import mongoose, { Document, Schema } from 'mongoose';

export interface IPendingSignup extends Document {
  email: string;
  password: string; // Hashed
  name?: string;
  whatsappNumber: string;
  verificationToken: string;
  tokenExpiry: Date;
  createdAt: Date;
}

const pendingSignupSchema = new Schema<IPendingSignup>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      trim: true,
    },
    whatsappNumber: {
      type: String,
      required: true,
      trim: true,
    },
    verificationToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    tokenExpiry: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 }, // Auto-delete expired documents
    },
  },
  {
    timestamps: true,
  }
);

// Index for cleanup
pendingSignupSchema.index({ tokenExpiry: 1 });

export const PendingSignup = mongoose.models.PendingSignup || mongoose.model<IPendingSignup>('PendingSignup', pendingSignupSchema);

