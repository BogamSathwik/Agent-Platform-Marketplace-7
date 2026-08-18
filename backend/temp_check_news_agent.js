const db = require('./db');

async function checkAgent() {
    try {
        const [rows] = await db.query("SELECT * FROM AIA_AGENT WHERE AIA_AGENT_NAME LIKE '%news%'");
        console.log('Agents found in AIA_AGENT:', rows.length);
        if (rows.length > 0) {
            for (const agent of rows) {
                console.log('Agent:', agent);
            }
        }
    } catch (err) {
        console.error('Error checking agent:', err.message);
    } finally {
        process.exit();
    }
}

checkAgent();
