const { MongoClient } = require('mongodb');
require('dotenv').config();

async function test() {
    const client = new MongoClient(process.env.MONGODB_URI);
    try {
        await client.connect();
        const db = client.db(process.env.MONGODB_DB_NAME);
        const coll = db.collection('kf_vendor');

        // Test Insert
        await coll.insertOne({ RECORD_TYPE: 'EXPERT_TEST', name: 'Test Expert' });
        console.log('Insert OK');

        // Test Find
        const doc = await coll.findOne({ RECORD_TYPE: 'EXPERT_TEST' });
        console.log('Find OK:', doc.name);

        // Test Update
        await coll.updateOne({ RECORD_TYPE: 'EXPERT_TEST' }, { $set: { billing: '100/hr' } });
        console.log('Update OK');

        const updated = await coll.findOne({ RECORD_TYPE: 'EXPERT_TEST' });
        console.log('Verified Update:', updated.billing);

    } catch (e) {
        console.error('Error:', e.message);
    } finally {
        await client.close();
    }
}
test();
