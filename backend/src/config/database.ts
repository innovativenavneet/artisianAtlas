import mongoose from "mongoose";
import { env } from "./env.ts";

let pendingConnect: Promise<void> | null = null;

export async function connectDatabase(uri: string = env.MONGODB_URI): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  if (!pendingConnect) {
    pendingConnect = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .then(() => undefined)
      .finally(() => {
        pendingConnect = null;
      });
  }
  await pendingConnect;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
