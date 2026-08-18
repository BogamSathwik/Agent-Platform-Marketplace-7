const db = require('./db');

async function checkUsageLogs() {
    try {
        const [rows] = await db.query('SELECT * FROM AIA_AGENT_USAGE ORDER BY ID DESC LIMIT 10');
        console.log("Latest Usage Logs in AIA_AGENT_USAGE:");
        console.table(rows);
    } catch (err) {
        console.error("Log check failed:", err.message);
    } finally {
        process.exit();
    }
}

checkUsageLogs();
