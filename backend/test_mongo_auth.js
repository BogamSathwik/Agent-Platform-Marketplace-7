const { MongoClient } = require('mongodb');

async function testConnection() {
    const urls = [
        'mongodb://CustomerSupport:nrkindex123@88.150.227.111:27017/nrkidex_prod',
        'mongodb://CustomerSupport:nrkindex123@88.150.227.111:27017/nrkidex_prod?authSource=admin',
        'mongodb://CustomerSupport:nrkindex123@88.150.227.111:27017/admin'
    ];

    for (const url of urls) {
        console.log(`Trying: ${url}`);
        const client = new MongoClient(url, { connectTimeoutMS: 5000 });
        try {
            await client.connect();
            console.log('SUCCESS!');
            const db = client.db('nrkidex_prod');
            const collections = await db.listCollections().toArray();
            console.log('Collections:', collections.map(c => c.name));
            process.exit(0);
        } catch (err) {
            console.log('FAILED:', err.message);
        } finally {
            await client.close();
        }
    }
    process.exit(1);
}

testConnection();
