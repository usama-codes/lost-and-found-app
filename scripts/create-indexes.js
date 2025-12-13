/**
 * Database Index Creation Script
 * 
 * Run this script once to ensure all indexes are created for optimal performance.
 * 
 * Usage: node scripts/create-indexes.js
 * 
 * Or run in MongoDB shell:
 * use lost-and-found-hub
 * db.items.createIndex({ status: 1, createdAt: -1 })
 * db.items.createIndex({ status: 1, type: 1, createdAt: -1 })
 * db.items.createIndex({ status: 1, category: 1, createdAt: -1 })
 * db.items.createIndex({ reportedBy: 1, createdAt: -1 })
 * db.items.createIndex({ type: 1 })
 * db.items.createIndex({ category: 1 })
 * db.items.createIndex({ reportedBy: 1 })
 * db.items.createIndex({ status: 1 })
 * db.items.createIndex({ createdAt: -1 })
 * db.users.createIndex({ contributionPoints: -1 })
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('MONGODB_URI not found in environment variables');
  process.exit(1);
}

async function createIndexes() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    
    // Item indexes
    console.log('Creating Item indexes...');
    await db.collection('items').createIndex({ status: 1, createdAt: -1 });
    await db.collection('items').createIndex({ status: 1, type: 1, createdAt: -1 });
    await db.collection('items').createIndex({ status: 1, category: 1, createdAt: -1 });
    await db.collection('items').createIndex({ reportedBy: 1, createdAt: -1 });
    await db.collection('items').createIndex({ type: 1 });
    await db.collection('items').createIndex({ category: 1 });
    await db.collection('items').createIndex({ reportedBy: 1 });
    await db.collection('items').createIndex({ status: 1 });
    await db.collection('items').createIndex({ createdAt: -1 });
    console.log('✓ Item indexes created');

    // User indexes
    console.log('Creating User indexes...');
    await db.collection('users').createIndex({ contributionPoints: -1 });
    console.log('✓ User indexes created');

    console.log('\n✅ All indexes created successfully!');
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error creating indexes:', error);
    process.exit(1);
  }
}

createIndexes();

