const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.PMO_DB_HOST,
    user: process.env.PMO_DB_USER,
    password: process.env.PMO_DB_PASS,
    database: process.env.PMO_DB_NAME,
    port: 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000 // 10 seconds timeout for remote
});

module.exports = pool;
