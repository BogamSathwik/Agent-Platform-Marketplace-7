const { MongoClient } = require('mongodb');

async function checkSchema() {
    const url = 'mongodb://CustomerSupport:nrkindex123@88.150.227.111:27017/admin';
    const client = new MongoClient(url);
    try {
        await client.connect();
        const db = client.db('nrkindex_prod');
        const vendor = await db.collection('kf_vendor').findOne({});
        console.log('Sample Vendor:');
        console.log(JSON.stringify(vendor, null, 2));
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkSchema();
