const db = require('./db');

const standardApps = [
    { name: "Room Booking System", desc: "Comprehensive room booking and guest management for hotels and lodges." },
    { name: "Beauty & Hair Appointment App", desc: "Digital booking and appointment management for parlors and salons." },
    { name: "Gym Management System", desc: "Track memberships, workouts, and trainers in one place." },
    { name: "Smart Shop Billing Software", desc: "Fast and easy billing solution for retail shops and restaurants." },
    { name: "Digital EMR & Clinic Management", desc: "Maintain patient records and manage clinic operations digitally." },
    { name: "School Management System", desc: "Complete solution for student records, attendance, and fee management." },
    { name: "Leasing & Rental Management", desc: "Track equipment rentals and maintenance schedules." },
    { name: "Industrial ERP Lite", desc: "Manage production, inventory, and orders for small industries." }
];

const categoryMappings = [
    { appName: "Room Booking System", catIds: [309, 163] },
    { appName: "Beauty & Hair Appointment App", catIds: [164, 165] },
    { appName: "Gym Management System", catIds: [338] },
    { appName: "Smart Shop Billing Software", catIds: [140, 166, 549, 174, 156, 167, 162, 177, 168, 169, 176, 180, 179, 181] },
    { appName: "Digital EMR & Clinic Management", catIds: [151, 154, 153, 152, 74] },
    { appName: "School Management System", catIds: [141] },
    { appName: "Leasing & Rental Management", catIds: [178] },
    { appName: "Industrial ERP Lite", catIds: [175] }
];

async function insertAppsAndMappings() {
    try {
        for (const app of standardApps) {
            // Check if exists
            const [[existing]] = await db.query('SELECT ID FROM APPLICATION_MAIN_LIST WHERE APP_NAME = ?', [app.name]);
            let appId;
            if (existing) {
                appId = existing.ID;
                console.log(`App exists: ${app.name} (ID: ${appId})`);
            } else {
                const [result] = await db.query(
                    'INSERT INTO APPLICATION_MAIN_LIST (APP_NAME, DESCRIPTION, GITHUB_LINK) VALUES (?, ?, ?)',
                    [app.name, app.desc, 'https://github.com/i3techno/platform-apps']
                );
                appId = result.insertId;
                console.log(`Created app: ${app.name} (ID: ${appId})`);
            }

            // Map to categories
            const mapping = categoryMappings.find(m => m.appName === app.name);
            if (mapping) {
                for (const catId of mapping.catIds) {
                    const [[exists]] = await db.query('SELECT ID FROM CATEGORY_APP_MAPPING WHERE CATEGORY_ID = ? AND APP_ID = ?', [catId, appId]);
                    if (!exists) {
                        await db.query('INSERT INTO CATEGORY_APP_MAPPING (CATEGORY_ID, APP_ID) VALUES (?, ?)', [catId, appId]);
                        console.log(`Mapped ${app.name} to Category ${catId}`);
                    }
                }
            }
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

insertAppsAndMappings();
