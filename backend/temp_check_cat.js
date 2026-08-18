const db = require('./db');
async function checkCat() {
    try {
        const [rows] = await db.query('SELECT * FROM KF_CATEGORY WHERE ID = 459');
        console.log('Category 459:', rows[0]);
    } finally { process.exit(); }
}
checkCat();
