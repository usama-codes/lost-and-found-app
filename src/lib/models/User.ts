import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

export interface IUser extends Document {
  email: string;
  password: string;
  name?: string;
  role: "user" | "admin";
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
      index: true, // Explicit index for faster lookups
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
      enum: ["user", "admin"],
      default: "user",
      index: true, // Index for admin queries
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
      index: true, // Index for verification status queries
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving (unless it's already hashed)
// Use cost factor of 8 instead of 10 for faster hashing (still secure)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  // Check if password is already hashed (bcrypt hashes start with $2a$, $2b$, or $2y$)
  if (this.password && /^\$2[ayb]\$.{56}$/.test(this.password)) {
    return; // Password is already hashed, skip hashing
  }

  const salt = await bcrypt.genSalt(8); // Reduced from 10 to 8 for faster hashing
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);
