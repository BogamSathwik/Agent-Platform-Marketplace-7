const mysql = require('mysql2/promise');

async function checkRemoteSchema() {
    let connection;
    try {
        console.log("Attempting to connect to pmo_prod...");
        connection = await mysql.createConnection({
            host: '88.150.227.111',
            user: 'pmo_prod_111',
            password: 'obiK^&(677',
            database: 'pmo_prod',
            connectTimeout: 5000 // 5 seconds
        });

        console.log("Connected to pmo_prod");
        const [columns] = await connection.query('DESCRIBE EMPLOY_REGISTRATION');
        console.log("Columns in EMPLOY_REGISTRATION:");
        console.table(columns.map(c => ({ Field: c.Field, Type: c.Type })));

    } catch (err) {
        console.error("Connection Failed:", err.message);
    } finally {
        if (connection) await connection.end();
    }
}

checkRemoteSchema();
