const { MongoClient } = require('mongodb');

async function testAuth() {
    const url = 'mongodb://CustomerSupport:nrkindex123@88.150.227.111:27017/admin';
    const client = new MongoClient(url);
    try {
        await client.connect();
        const admin = client.db().admin();
        const dbs = await admin.listDatabases();
        console.log('Databases:', dbs.databases.map(d => d.name));
        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}

testAuth();
