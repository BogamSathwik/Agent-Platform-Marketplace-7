const db = require('./db');

async function checkApp() {
    try {
        const [rows] = await db.query("SELECT * FROM APPLICATION_MAIN_LIST WHERE APP_NAME LIKE '%leader%'");
        console.log('Apps found:', rows.length);
        if (rows.length > 0) {
            for (const app of rows) {
                console.log('App:', app);
                const [mappings] = await db.query("SELECT * FROM CATEGORY_APP_MAPPING WHERE APP_ID = ?", [app.ID]);
                console.log('Mappings for App ID', app.ID, ':', mappings);
            }
        }
    } catch (err) {
        console.error('Error checking app:', err.message);
    } finally {
        process.exit();
    }
}

checkApp();
