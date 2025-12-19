import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  isConnecting: boolean;
  lastConnectAttempt: number;
}

declare global {
  var mongoose: MongooseCache | undefined;
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = {
    conn: null,
    promise: null,
    isConnecting: false,
    lastConnectAttempt: 0,
  };
}

// Check if mongoose is already connected (faster than awaiting)
export function isConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

// Get existing connection if available (synchronous, ultra-fast)
export function getConnection(): typeof mongoose | null {
  if (isConnected()) {
    return mongoose;
  }
  return cached?.conn || null;
}

async function dbConnect(): Promise<typeof mongoose> {
  // Fast path: Already connected
  if (isConnected()) {
    return mongoose;
  }

  // Return cached connection if valid
  if (cached!.conn && mongoose.connection.readyState === 1) {
    return cached!.conn;
  }

  const MONGODB_URI = process.env.MONGODB_URI;

  if (!MONGODB_URI) {
    throw new Error("Please define the MONGODB_URI environment variable");
  }

  // If already connecting, wait for the existing promise
  if (cached!.promise && cached!.isConnecting) {
    try {
      cached!.conn = await cached!.promise;
      return cached!.conn;
    } catch (e) {
      // Connection failed, reset and try again
      cached!.promise = null;
      cached!.isConnecting = false;
    }
  }

  // Debounce rapid reconnection attempts (minimum 1 second between attempts)
  const now = Date.now();
  if (now - cached!.lastConnectAttempt < 1000 && cached!.promise) {
    cached!.conn = await cached!.promise;
    return cached!.conn;
  }

  cached!.isConnecting = true;
  cached!.lastConnectAttempt = now;

  const opts: mongoose.ConnectOptions = {
    bufferCommands: true, // Enable command buffering for better resilience
    maxPoolSize: 20, // Increased for better concurrency
    minPoolSize: 5, // Keep more connections warm
    serverSelectionTimeoutMS: 3000, // Faster timeout (was 5000)
    socketTimeoutMS: 30000, // Reduced (was 45000)
    maxIdleTimeMS: 60000, // Keep connections longer (was 30000)
    connectTimeoutMS: 5000, // Add explicit connect timeout
    heartbeatFrequencyMS: 10000, // More frequent heartbeats
    retryWrites: true, // Enable retry writes for resilience
    retryReads: true, // Enable retry reads
  };

  cached!.promise = mongoose.connect(MONGODB_URI, opts);

  try {
    cached!.conn = await cached!.promise;
    cached!.isConnecting = false;

    // Set up connection event handlers (only once)
    if (!mongoose.connection.listenerCount("error")) {
      mongoose.connection.on("error", (err) => {
        console.error("MongoDB connection error:", err);
        cached!.conn = null;
        cached!.promise = null;
        cached!.isConnecting = false;
      });

      mongoose.connection.on("disconnected", () => {
        console.log("MongoDB disconnected");
        cached!.conn = null;
        cached!.promise = null;
        cached!.isConnecting = false;
      });
    }

    return cached!.conn;
  } catch (e) {
    cached!.promise = null;
    cached!.isConnecting = false;
    throw e;
  }
}

// Ensure connection is established (call during app startup)
export async function ensureConnection(): Promise<void> {
  await dbConnect();
}

export default dbConnect;
