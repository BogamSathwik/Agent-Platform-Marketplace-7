const { MongoClient } = require('mongodb');
require('dotenv').config();
let db;
let client;


async function connectMongo() {
    if (db) return db;
    const url = process.env.MONGODB_URI;
    if (!url) {
        throw new Error("MONGODB_URI is not defined in environment variables");
    }
    const dbName = process.env.MONGODB_DB_NAME || 'nrkindex_prod';
    try {
        if (!client) {
            client = new MongoClient(url, {
                serverSelectionTimeoutMS: 2500,
                connectTimeoutMS: 2500,
            });
        }
        await client.connect();
        console.log('Connected successfully to MongoDB');
        db = client.db(dbName);
        return db;
    } catch (error) {
        console.error('MongoDB connection error:', error.message);
        throw error;
    }
}

module.exports = { connectMongo };
