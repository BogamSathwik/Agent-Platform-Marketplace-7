const db = require('./db');

async function createUsageTable() {
    try {
        console.log('Creating agent_usage_logs table...');
        await db.query(`
            CREATE TABLE IF NOT EXISTS agent_usage_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                agent_id INT,
                app_name VARCHAR(255),
                user_email VARCHAR(255),
                action_type VARCHAR(50) DEFAULT 'launch',
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('Success: agent_usage_logs table is ready.');
    } catch (err) {
        console.error('Error creating table:', err.message);
    } finally {
        process.exit();
    }
}

createUsageTable();
