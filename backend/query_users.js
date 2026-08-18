const db = require('./db');

async function getManeesha() {
    try {
        console.log("Querying users table...");
        const [users] = await db.query('SELECT id, full_name, email, password FROM users WHERE full_name LIKE "%maneesha%" OR email LIKE "%maneesha%"');
        console.log("Users found:", users);

        console.log("Querying admins table...");
        const [admins] = await db.query('SELECT id, username, email FROM admins WHERE username LIKE "%maneesha%" OR email LIKE "%maneesha%"');
        console.log("Admins found:", admins);

        // Let's also print a list of all users to be sure
        const [allUsers] = await db.query('SELECT id, full_name, email FROM users LIMIT 50');
        console.log("All users (up to 50):", allUsers);
        
    } catch (err) {
        console.error("Database query failed:", err.message);
    } finally {
        process.exit(0);
    }
}

getManeesha();
