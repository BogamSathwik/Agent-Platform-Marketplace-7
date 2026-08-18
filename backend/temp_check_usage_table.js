const db = require('./db');

async function checkSchema() {
    try {
        const [cols] = await db.query('DESCRIBE AIA_AGENT_USAGE');
        console.log("Schema for AIA_AGENT_USAGE:");
        console.table(cols.map(c => ({ Field: c.Field, Type: c.Type })));
    } catch (err) {
        console.error("Table check failed:", err.message);
    } finally {
        process.exit();
    }
}

checkSchema();
