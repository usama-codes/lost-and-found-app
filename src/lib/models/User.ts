import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  email: string;
  password: string;
  name?: string;
  role: 'user' | 'admin';
  whatsappNumber?: string;
  whatsappNumberVerified: boolean;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    name: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    whatsappNumber: {
      type: String,
      trim: true,
    },
    whatsappNumberVerified: {
      type: Boolean,
      default: true, // Phone verification no longer required
    },
    emailVerified: {
      type: Boolean,
      default: true, // Set to true when account is created (after email verification)
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving (unless it's already hashed)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  
  // Check if password is already hashed (bcrypt hashes start with $2a$, $2b$, or $2y$)
  if (this.password && /^\$2[ayb]\$.{56}$/.test(this.password)) {
    return; // Password is already hashed, skip hashing
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Note: email already has unique:true which creates an index

export const User = mongoose.models.User || mongoose.model<IUser>('User', userSchema);

