const mysql = require('mysql2/promise');

async function checkRemoteSchema() {
    try {
        const connection = await mysql.createConnection({
            host: '88.150.227.111',
            user: 'pmo_prod_111',
            password: 'obiK^&(677',
            database: 'pmo_prod'
        });

        console.log("Connected to pmo_prod");

        const [columns] = await connection.query('DESCRIBE EMPLOY_REGISTRATION');
        console.log("Columns in EMPLOY_REGISTRATION:");
        console.table(columns.map(c => ({ Field: c.Field, Type: c.Type })));

        await connection.end();
    } catch (err) {
        console.error("Connection Failed:", err.message);
    }
}

checkRemoteSchema();
