const db = require('./db');

async function updateSchema() {
    try {
        console.log('Adding CLIENT_COUNT to APPLICATION_MAIN_LIST...');
        await db.query("ALTER TABLE APPLICATION_MAIN_LIST ADD COLUMN CLIENT_COUNT INT DEFAULT 0");
        console.log('Successfully added to APPLICATION_MAIN_LIST.');

        console.log('Adding CLIENT_COUNT to AIA_AGENT...');
        await db.query("ALTER TABLE AIA_AGENT ADD COLUMN CLIENT_COUNT INT DEFAULT 0");
        console.log('Successfully added to AIA_AGENT.');

    } catch (err) {
        if (err.code === 'ER_DUP_COLUMN') {
            console.log('Column already exists.');
        } else {
            console.error('Error updating schema:', err.message);
        }
    } finally {
        process.exit();
    }
}

updateSchema();
