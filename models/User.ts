import mongoose, { Schema, Model, Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  whatsappNumber: string;
  profileImage?: string;
  contributionPoints: number;
  badge: "bronze" | "silver" | "gold";
  itemsReported: number;
  successfulMatches: number;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>({
  name: {
    type: String,
    required: [true, "Name is required"],
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    lowercase: true,
    validate: {
      validator: function (email: string) {
        return email.toLowerCase().endsWith("@student.nust.edu.pk");
      },
      message:
        "Email must be a valid NUST student email (@student.nust.edu.pk)",
    },
  },
  password: {
    type: String,
    required: [true, "Password is required"],
  },
  whatsappNumber: {
    type: String,
    required: [true, "WhatsApp number is required"],
  },
  profileImage: {
    type: String,
  },
  contributionPoints: {
    type: Number,
    default: 0,
    index: true,
  },
  badge: {
    type: String,
    enum: ["bronze", "silver", "gold"],
    default: "bronze",
  },
  itemsReported: {
    type: Number,
    default: 0,
  },
  successfulMatches: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
