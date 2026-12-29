// ============================================================
// MongoDB Atlas Database Connection (config/db.js)
// Mongoose library se cloud database (sevasetu) connect hota hai.
// ============================================================

const mongoose = require('mongoose');

const connectDB = async () => {
  // .env file se MongoDB Atlas connection string nikalo
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not configured in server/.env');
  }

  // Only valid schema fields ko query me allow karo (extra safety)
  mongoose.set('strictQuery', true);

  // Atlas cluster se connect karo (10 second timeout)
  const conn = await mongoose.connect(uri, {
    autoIndex: true, // Schema me diye gaye indexes (jaise unique slot lock) automatically bana do
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB Connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;
