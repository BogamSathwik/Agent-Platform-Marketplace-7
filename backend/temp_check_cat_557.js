const db = require('./db');
async function checkCat() {
    try {
        const [rows] = await db.query('SELECT * FROM KF_CATEGORY WHERE ID = 557');
        console.log('Category 557:', rows[0]);
    } finally { process.exit(); }
}
checkCat();
