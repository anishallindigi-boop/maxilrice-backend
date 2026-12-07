'use strict';

const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

// Share the exact same configuration as the Next.js app. Local server/.env
// values (loaded second) take precedence over the values in my-app/.env.local.
dotenv.config({ path: path.resolve(__dirname, '../../my-app/.env.local') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

mongoose.set('strictQuery', true);

let connectionPromise = null;

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured');
  }

  connectionPromise = mongoose
    .connect(process.env.MONGODB_URI, {
      bufferCommands: false,
      dbName: process.env.MONGODB_DB_NAME || undefined,
    })
    .catch((error) => {
      connectionPromise = null;
      throw error;
    });

  return connectionPromise;
}

module.exports = { connectToDatabase, mongoose };
