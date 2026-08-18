const { MongoClient } = require('mongodb');

async function checkContracts() {
    const client = new MongoClient('mongodb://localhost:27017');
    await client.connect();
    const db = client.db('i3platform');

    // Register a mock project
    const contract = {
        RECORD_TYPE: 'CONTRACT',
        userId: 999,
        userEmail: 'test_user@example.com',
        expertId: null,
        expertName: null,
        targetType: 'APP',
        targetId: null,
        targetName: 'Test Register Form Project',
        price: '$100',
        br_document: 'Need an app for testing',
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date()
    };

    await db.collection('kf_vendor').insertOne(contract);
    console.log("Inserted mockup contract");

    const contracts = await db.collection('kf_vendor').find({ RECORD_TYPE: 'CONTRACT' }).sort({ createdAt: -1 }).limit(1).toArray();
    console.log("Latest Contract:", contracts[0]);

    await client.close();
}

checkContracts();
