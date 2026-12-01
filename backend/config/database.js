import mongoose from 'mongoose';
import { bootstrapMongoStoreIfNeeded } from '../store/db.js';

let connectedMode = 'local-json';

export function getDatabaseMode() {
  return connectedMode;
}

export function isMongoConnected() {
  return connectedMode === 'mongodb' && mongoose.connection.readyState === 1;
}

export async function initDatabase() {
  const uri = String(process.env.MONGODB_URI || '').trim();
  if (!uri) {
    connectedMode = 'local-json';
    console.log('[DB] MONGODB_URI not set — running with local JSON store (backend/data/store.json)');
    return { mode: connectedMode };
  }

  mongoose.set('strictQuery', true);
  mongoose.set('sanitizeFilter', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 6000
  });

  connectedMode = 'mongodb';
  await bootstrapMongoStoreIfNeeded();
  console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
  return { mode: connectedMode, database: mongoose.connection.name };
}

export default initDatabase;
