const mysql = require('mysql2/promise');

async function testArthipLogin() {
    let db_pmo;
    try {
        db_pmo = await mysql.createConnection({
            host: '88.150.227.111',
            user: 'pmo_prod_111',
            password: 'obiK^&(677',
            database: 'pmo_prod'
        });

        console.log("PMO DB Connected.");

        const email = 'arthip';
        const password = 'arthi@17';

        const [pmoRows] = await db_pmo.query(
            'SELECT * FROM EMPLOY_REGISTRATION WHERE (EMAIL = ? OR USERNAME = ?) AND (STATUS = ? OR STATUS = ?)',
            [email, email, 'Active', 'ACTIVE']
        );

        if (pmoRows.length > 0) {
            const pmoUser = pmoRows[0];
            console.log("User Found:", pmoUser.USERNAME);
            if (password === pmoUser.PASSWORD) {
                console.log("Success: Password matches!");
            } else {
                console.log("Fail: Password does not match. Expected:", pmoUser.PASSWORD);
            }
        } else {
            console.log("Fail: User not found with query.");
        }
    } catch (err) {
        console.error("Test Failed:", err.message);
    } finally {
        if (db_pmo) await db_pmo.end();
    }
}

testArthipLogin();
