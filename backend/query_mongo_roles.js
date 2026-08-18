const { connectMongo } = require('./mongo');

async function test() {
    try {
        const mongo = await connectMongo();
        console.log("Connected to MongoDB.");
        
        const emails = [
            'maneeshashaik0408@gmail.com',
            'maneeshashaik@gmail.com',
            'user_1572@example.com'
        ];

        for (const email of emails) {
            try {
                const roleMapping = await mongo.collection('user_roles').findOne({ email: email });
                console.log(`Role mapping for ${email}:`, roleMapping);
            } catch (err) {
                console.error(`Failed to get role mapping for ${email}:`, err.message);
            }

            try {
                const expert = await mongo.collection('kf_vendor').findOne({ email: email, RECORD_TYPE: 'EXPERT' });
                console.log(`Expert info for ${email}:`, expert);
            } catch (err) {
                console.error(`Failed to get expert info for ${email}:`, err.message);
            }
        }
    } catch (err) {
        console.error("MongoDB connection failed:", err.message);
    } finally {
        process.exit(0);
    }
}

test();
