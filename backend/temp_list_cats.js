const db = require('./db');

async function listCategories() {
    try {
        const [rows] = await db.query('SELECT ID, MAIN_CATEGORY, SUB_CATEGORY FROM KF_CATEGORY');
        console.log(JSON.stringify(rows, null, 2));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

listCategories();
