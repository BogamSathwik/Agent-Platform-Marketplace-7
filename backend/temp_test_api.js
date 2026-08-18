const db = require('./db');

async function testApi() {
    try {
        const [rows] = await db.query(`
            SELECT a.*, c.MAIN_CATEGORY, c.SUB_CATEGORY
            FROM APPLICATION_MAIN_LIST a
            LEFT JOIN CATEGORY_APP_MAPPING m ON a.ID = m.APP_ID
            LEFT JOIN KF_CATEGORY c ON m.CATEGORY_ID = c.ID
            ORDER BY a.APP_NAME
        `);
        const newsAgent = rows.find(r => r.APP_NAME === 'News Agent');
        console.log('News Agent in API response:', newsAgent ? 'Found' : 'Not Found');
        if (newsAgent) {
            console.log('Details:', newsAgent);
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

testApi();
