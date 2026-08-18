const db = require('./db');

const targetSubCategories = [
    "Hotel", "Resort", "Lodge", "Beauty Parlour", "Hair Saloon", "Hair Salon", "Gym", "Restaurant",
    "Textile", "footwear shop", "Mobile", "Pet Shop", "Lab", "Jewellery", "Jewelry", "Bakery",
    "Super Market", "Clinic", "Ayurveda", "Yoga", "Furniture Shop", "Hospital", "School",
    "Tailoring", "PhotoStat", "stationery", "Tea", "Coffee", "Tools", "Meat Shop", "Fish Market",
    "Fruit Shop", "Workshop", "Medical Store", "manufacturing", "Private Institution", "Akshaya", "eseva"
];

async function findCategories() {
    try {
        const [rows] = await db.query('SELECT ID, MAIN_CATEGORY, SUB_CATEGORY FROM KF_CATEGORY');
        const results = {};

        targetSubCategories.forEach(target => {
            const matches = rows.filter(r =>
                r.SUB_CATEGORY.toLowerCase().includes(target.toLowerCase()) ||
                r.MAIN_CATEGORY.toLowerCase().includes(target.toLowerCase())
            );
            if (matches.length > 0) {
                results[target] = matches.map(m => ({ id: m.ID, name: `${m.MAIN_CATEGORY} / ${m.SUB_CATEGORY}` }));
            } else {
                results[target] = "NOT_FOUND";
            }
        });

        console.log(JSON.stringify(results, null, 2));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

findCategories();
