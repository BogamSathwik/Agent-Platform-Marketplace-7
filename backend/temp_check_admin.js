const db = require('./db');

async function testAdmin() {
    try {
        const [rows] = await db.query('SELECT * FROM admins WHERE username = ?', ['admin_test']);
        console.log('Admin found:', rows.length > 0);
        if (rows.length > 0) {
            console.log('Admin row:', rows[0]);
        }
    } catch (err) {
        console.error('Error fetching admin:', err.message);
    } finally {
        process.exit();
    }
}

testAdmin();
