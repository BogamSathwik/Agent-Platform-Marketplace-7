const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function testFallback() {
    let db_pmo;
    try {
        db_pmo = await mysql.createConnection({
            host: '88.150.227.111',
            user: 'pmo_prod_111',
            password: 'obiK^&(677',
            database: 'pmo_prod'
        });

        console.log("PMO DB Connected.");

        // Try searching for an active user
        const [rows] = await db_pmo.query('SELECT EMAIL, PASSWORD FROM EMPLOY_REGISTRATION WHERE STATUS = "ACTIVE" LIMIT 1');
        if (rows.length > 0) {
            console.log("Success: Found active user for testing.");
            console.log("Email:", rows[0].EMAIL);
            console.log("Password Length:", rows[0].PASSWORD ? rows[0].PASSWORD.length : 0);
        } else {
            console.log("No active users found in EMPLOY_REGISTRATION.");
        }
    } catch (err) {
        console.error("Test Failed:", err.message);
    } finally {
        if (db_pmo) await db_pmo.end();
    }
}

testFallback();
