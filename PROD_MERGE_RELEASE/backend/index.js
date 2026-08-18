const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const { connectMongo } = require('./mongo');
const Groq = require('groq-sdk');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 11450;
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_key_123';

// Initialize Groq lazily if possible or just use the key directly in the route
let groq;
const getGroq = () => {
    if (!groq && process.env.GROQ_API_KEY && !process.env.GROQ_API_KEY.includes('your_')) {
        groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    }
    return groq;
};

app.use(cors());
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ status: 'ok', server_time: new Date() }));
app.use('/uploads', express.static('uploads'));

// Multer Config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, 'uploads');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage });

// --- Authentication Middleware ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Access denied' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
};

const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'ADMIN') {
        next();
    } else {
        res.status(403).json({ error: 'Admin access required' });
    }
};

// --- Auth Endpoints --- (Rest of existing auth code)
app.post('/api/auth/register', async (req, res) => {
    const { fullName, email, password, role = 'USER', experienceYears = 0 } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await db.query(
            'INSERT INTO users (full_name, email, password, role) VALUES (?, ?, ?, ?)',
            [fullName, email, hashedPassword, role]
        );

        // If registering as expert, also create a record in MongoDB kf_vendor
        if (role === 'EXPERT') {
            const mongo = await connectMongo();
            await mongo.collection('kf_vendor').insertOne({
                RECORD_TYPE: 'EXPERT',
                email: email,
                name: fullName,
                experience_years: parseInt(experienceYears),
                onboarding_status: parseInt(experienceYears) >= 5 ? 'VERIFICATION_PENDING' : 'ONBOARDING_IN_PROGRESS',
                implementation_count: 0,
                avg_time: 'N/A',
                billing_info: 'N/A',
                projects_summary: '',
                certifications: [],
                portfolio_projects: [],
                onboarding_progress: {
                    online_test: { status: 'NOT_STARTED' },
                    machine_test: { status: 'LOCKED' },
                    dummy_projects: [] // Array of { name, status, submittedAt, quality_score, time_taken }
                },
                createdAt: new Date()
            });
        }

        res.json({ success: true, userId: result.insertId });
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Email already exists' });
        // Auto-fix if role column is missing
        if (error.message.includes("Unknown column 'role'")) {
            await db.query("ALTER TABLE users ADD COLUMN role VARCHAR(20) DEFAULT 'USER'");
            return res.status(500).json({ error: 'Table updated, please try again' });
        }
        res.status(500).json({ error: 'Registration failed' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password, loginRole } = req.body; // loginRole: 'USER', 'ADMIN', 'EXPERT'
    try {
        if (loginRole === 'ADMIN') {
            const [rows] = await db.query('SELECT * FROM admins WHERE username = ?', [email]);
            if (rows.length === 0) return res.status(401).json({ error: 'Invalid admin credentials' });
            const admin = rows[0];
            const validPass = await bcrypt.compare(password, admin.password_hash).catch(() => password === admin.password_hash);
            if (!validPass) return res.status(401).json({ error: 'Invalid admin credentials' });
            const token = jwt.sign({ id: admin.id, username: admin.username, role: 'ADMIN' }, JWT_SECRET);
            return res.json({ token, role: 'ADMIN', user: { name: admin.username } });
        } else {
            const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
            if (rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });
            const user = rows[0];

            // Check role if specified
            if (loginRole && user.role !== loginRole) {
                return res.status(403).json({ error: `You are not registered as an ${loginRole}` });
            }

            const validPass = await bcrypt.compare(password, user.password).catch(() => password === user.password);
            if (!validPass) return res.status(401).json({ error: 'Invalid credentials' });
            const token = jwt.sign({ id: user.id, email: user.email, role: user.role || 'USER' }, JWT_SECRET);
            return res.json({ token, role: user.role || 'USER', user: { name: user.full_name, email: user.email } });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// --- App Endpoints ---
app.get('/api/categories', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM KF_CATEGORY WHERE STATUS = "ACTIVE" ORDER BY MAIN_CATEGORY');
        res.json(rows);
    } catch (error) { console.error(error); res.status(500).json({ error: 'Database error' }); }
});

app.get('/api/apps/category/:id', async (req, res) => {
    try {
        const [apps] = await db.query(`
            SELECT a.*, 'OFFICIAL' as source
            FROM APPLICATION_MAIN_LIST a
            JOIN CATEGORY_APP_MAPPING m ON a.ID = m.APP_ID
            WHERE m.CATEGORY_ID = ?
        `, [req.params.id]);
        const [requests] = await db.query(`
            SELECT AIA_TASK_ID as ID, AIA_TASK_NAME as APP_NAME, AIA_TASK_DESCRIPTION as DESCRIPTION, 'REQUEST' as source, AIA_STATUS as status
            FROM AIA_TASK
            WHERE MODULE_ID = ? AND AIA_TASK_TYPE = 'APP_REQUEST'
        `, [req.params.id]);
        res.json([...apps, ...requests]);
    } catch (error) { console.error(error); res.status(500).json({ error: 'Database error' }); }
});

// Admin: Search Applications (MySQL)
app.get('/api/admin/applications/search', authenticateToken, isAdmin, async (req, res) => {
    const { q } = req.query;
    try {
        const query = q ? `%${q}%` : '%';
        const [rows] = await db.query(`
            SELECT a.*, c.ID as categoryId, c.MAIN_CATEGORY, c.SUB_CATEGORY
            FROM APPLICATION_MAIN_LIST a
            LEFT JOIN CATEGORY_APP_MAPPING m ON a.ID = m.APP_ID
            LEFT JOIN KF_CATEGORY c ON m.CATEGORY_ID = c.ID
            WHERE a.APP_NAME LIKE ? OR a.DESCRIPTION LIKE ?
            ORDER BY a.APP_NAME
        `, [query, query]);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Database error during search' });
    }
});

// Admin: Add Application (MySQL)
app.post('/api/admin/applications', authenticateToken, isAdmin, async (req, res) => {
    const { APP_NAME, DESCRIPTION, GITHUB_LINK, categoryId, VENDOR_NAME } = req.body;
    try {
        const [appResult] = await db.query(
            'INSERT INTO APPLICATION_MAIN_LIST (APP_NAME, DESCRIPTION, GITHUB_LINK, VENDOR_NAME) VALUES (?, ?, ?, ?)',
            [APP_NAME, DESCRIPTION, GITHUB_LINK || '', VENDOR_NAME || '']
        );
        const appId = appResult.insertId;
        if (categoryId) {
            await db.query('INSERT INTO CATEGORY_APP_MAPPING (CATEGORY_ID, APP_ID) VALUES (?, ?)', [categoryId, appId]);
        }
        res.json({ success: true, appId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Database error while adding application' });
    }
});

// Admin: Update Application (MySQL)
app.put('/api/admin/applications/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    const { APP_NAME, DESCRIPTION, GITHUB_LINK, categoryId, VENDOR_NAME } = req.body;
    try {
        await db.query(
            'UPDATE APPLICATION_MAIN_LIST SET APP_NAME = ?, DESCRIPTION = ?, GITHUB_LINK = ?, VENDOR_NAME = ? WHERE ID = ?',
            [APP_NAME, DESCRIPTION, GITHUB_LINK, VENDOR_NAME || '', id]
        );
        if (categoryId) {
            // Update mapping - simpler to delete and re-insert or use INSERT ... ON DUPLICATE KEY 
            // but for mapping we just update where APP_ID matches
            await db.query('DELETE FROM CATEGORY_APP_MAPPING WHERE APP_ID = ?', [id]);
            await db.query('INSERT INTO CATEGORY_APP_MAPPING (CATEGORY_ID, APP_ID) VALUES (?, ?)', [categoryId, id]);
        }
        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Database error during update' });
    }
});

// Admin: Add Vendor (MongoDB)
app.post('/api/admin/vendors', authenticateToken, isAdmin, async (req, res) => {
    const vendorData = req.body;
    try {
        const mongo = await connectMongo();
        const result = await mongo.collection('kf_vendor').insertOne({
            ...vendorData,
            VEND_ID: Math.floor(Math.random() * 1000000), // Mock random ID
            VEND_STATUS: 1,
            VEND_SDATE: new Date()
        });
        res.json({ success: true, vendorId: result.insertedId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'MongoDB error while adding vendor' });
    }
});

// Admin: Search Vendors (MongoDB)
app.get('/api/admin/vendors/search', authenticateToken, isAdmin, async (req, res) => {
    const { q } = req.query;
    try {
        const mongo = await connectMongo();
        const query = q ? {
            $or: [
                { VEND_TITL: { $regex: q, $options: 'i' } },
                { VEND_CATEGRY: { $regex: q, $options: 'i' } },
                { CITY: { $regex: q, $options: 'i' } },
                { email: { $regex: q, $options: 'i' } }
            ]
        } : {};
        const vendors = await mongo.collection('kf_vendor')
            .find(query)
            .limit(20)
            .toArray();
        res.json(vendors);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'MongoDB error during search' });
    }
});

// Admin: Update Vendor (MongoDB)
app.put('/api/admin/vendors/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    delete updateData._id;
    try {
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');
        const result = await mongo.collection('kf_vendor').updateOne({ _id: new ObjectId(id) }, { $set: updateData });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'MongoDB error' }); }
});

// --- Expert Endpoints (MongoDB) ---

app.get('/api/experts', async (req, res) => {
    try {
        const mongo = await connectMongo();
        const experts = await mongo.collection('kf_vendor').find({ RECORD_TYPE: 'EXPERT', STATUS: 'ACTIVE' }).toArray();
        res.json(experts);
    } catch (error) {
        console.error('Experts Fetch Error:', error);
        res.status(500).json({ error: 'MongoDB error' });
    }
});

app.post('/api/admin/experts', authenticateToken, isAdmin, async (req, res) => {
    try {
        const mongo = await connectMongo();
        const expertData = {
            ...req.body,
            RECORD_TYPE: 'EXPERT',
            STATUS: 'ACTIVE',
            CREATED_AT: new Date()
        };
        const result = await mongo.collection('kf_vendor').insertOne(expertData);
        res.json({ success: true, id: result.insertedId });
    } catch (error) { res.status(500).json({ error: 'MongoDB error' }); }
});

app.put('/api/admin/experts/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    delete updateData._id;
    try {
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');
        await mongo.collection('kf_vendor').updateOne(
            { _id: new ObjectId(id), RECORD_TYPE: 'EXPERT' },
            { $set: { ...updateData, updatedAt: new Date() } }
        );
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'MongoDB error' }); }
});

// --- Contract & Assignment Endpoints (MongoDB) ---

// User: Hire an expert
app.post('/api/contracts', authenticateToken, async (req, res) => {
    const { expertId, expertName, targetType, targetId, targetName, price } = req.body;
    try {
        const mongo = await connectMongo();
        const contract = {
            RECORD_TYPE: 'CONTRACT',
            userId: req.user.id,
            userEmail: req.user.email,
            expertId,
            expertName,
            targetType,
            targetId,
            targetName,
            price,
            status: expertId ? 'ASSIGNED' : 'PENDING',
            createdAt: new Date(),
            updatedAt: new Date()
        };
        const result = await mongo.collection('kf_vendor').insertOne(contract);
        res.json({ success: true, contractId: result.insertedId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create contract' });
    }
});

// User: Get my contracts
// Expert: Get my profile
app.get('/api/expert/profile', authenticateToken, async (req, res) => {
    if (req.user.role !== 'EXPERT') return res.status(403).json({ error: 'Expert access only' });
    try {
        const mongo = await connectMongo();
        const profile = await mongo.collection('kf_vendor').findOne({ RECORD_TYPE: 'EXPERT', email: req.user.email });
        res.json(profile || {});
    } catch (error) { res.status(500).json({ error: 'Database error' }); }
});

// Expert: Update Portfolio/Experience
app.post('/api/expert/portfolio', authenticateToken, async (req, res) => {
    if (req.user.role !== 'EXPERT') return res.status(403).json({ error: 'Expert access only' });
    const { projects } = req.body;
    try {
        const mongo = await connectMongo();
        await mongo.collection('kf_vendor').updateOne(
            { RECORD_TYPE: 'EXPERT', email: req.user.email },
            { $set: { portfolio_projects: projects, updatedAt: new Date() } }
        );
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Database error' }); }
});

// Expert: Update Onboarding Progress
app.post('/api/expert/onboarding/update', authenticateToken, async (req, res) => {
    if (req.user.role !== 'EXPERT') return res.status(403).json({ error: 'Expert access only' });
    const { onboarding_progress } = req.body;
    try {
        const mongo = await connectMongo();
        await mongo.collection('kf_vendor').updateOne(
            { RECORD_TYPE: 'EXPERT', email: req.user.email },
            {
                $set: {
                    onboarding_progress,
                    updatedAt: new Date()
                }
            }
        );
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Database error' }); }
});

// Expert: Add Certification
app.post('/api/expert/certify', authenticateToken, async (req, res) => {
    if (req.user.role !== 'EXPERT') return res.status(403).json({ error: 'Expert access only' });
    const { certName } = req.body;
    try {
        const mongo = await connectMongo();
        await mongo.collection('kf_vendor').updateOne(
            { RECORD_TYPE: 'EXPERT', email: req.user.email },
            { $addToSet: { certifications: { name: certName, date: new Date() } }, $set: { updatedAt: new Date() } }
        );
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Database error' }); }
});

// Expert: Get assigned contracts
app.get('/api/expert/contracts', authenticateToken, async (req, res) => {
    if (req.user.role !== 'EXPERT') return res.status(403).json({ error: 'Expert access only' });
    try {
        const mongo = await connectMongo();
        // Since expertName or expertId is stored in contract
        const profile = await mongo.collection('kf_vendor').findOne({ email: req.user.email, RECORD_TYPE: 'EXPERT' });
        const contracts = await mongo.collection('kf_vendor')
            .find({ RECORD_TYPE: 'CONTRACT', expertId: profile?._id.toString() })
            .sort({ createdAt: -1 })
            .toArray();
        res.json(contracts);
    } catch (error) { res.status(500).json({ error: 'Database error' }); }
});

app.get('/api/user/contracts', authenticateToken, async (req, res) => {
    try {
        const mongo = await connectMongo();
        const contracts = await mongo.collection('kf_vendor')
            .find({ RECORD_TYPE: 'CONTRACT', userEmail: req.user.email })
            .sort({ createdAt: -1 })
            .toArray();
        res.json(contracts);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch contracts' });
    }
});

// Expert: Get unassigned contracts for bidding
app.get('/api/expert/contracts/open', authenticateToken, async (req, res) => {
    if (req.user.role !== 'EXPERT') return res.status(403).json({ error: 'Expert access only' });
    try {
        const mongo = await connectMongo();
        const contracts = await mongo.collection('kf_vendor')
            .find({ RECORD_TYPE: 'CONTRACT', expertId: { $in: [null, ''] } })
            .sort({ createdAt: -1 })
            .toArray();
        res.json(contracts);
    } catch (error) { res.status(500).json({ error: 'Database error' }); }
});

// Admin: Get all contracts
app.get('/api/admin/contracts', authenticateToken, isAdmin, async (req, res) => {
    try {
        const mongo = await connectMongo();
        const contracts = await mongo.collection('kf_vendor')
            .find({ RECORD_TYPE: 'CONTRACT' })
            .sort({ createdAt: -1 })
            .toArray();
        res.json(contracts);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch all contracts' });
    }
});

// Admin: Create new contract
app.post('/api/admin/contracts', authenticateToken, isAdmin, async (req, res) => {
    try {
        const mongo = await connectMongo();
        const contract = {
            ...req.body,
            RECORD_TYPE: 'CONTRACT',
            status: 'PENDING',
            createdAt: new Date(),
            updatedAt: new Date()
        };
        const result = await mongo.collection('kf_vendor').insertOne(contract);
        res.json({ success: true, id: result.insertedId });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create contract' });
    }
});

// Admin: Update contract (Assign expert or change status)
app.put('/api/admin/contracts/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    delete updateData._id;
    try {
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');
        await mongo.collection('kf_vendor').updateOne(
            { _id: new ObjectId(id), RECORD_TYPE: 'CONTRACT' },
            { $set: { ...updateData, updatedAt: new Date() } }
        );
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update contract' });
    }
});

// Admin: Upload project documents
app.post('/api/admin/contracts/:id/documents', authenticateToken, isAdmin, upload.single('file'), async (req, res) => {
    const { id } = req.params;
    const { docType } = req.body;
    console.log(`[Upload] Request for ID: ${id}, DocType: ${docType}`);

    if (!req.file) {
        console.log('[Upload] Error: No file in request');
        return res.status(400).json({ error: 'No file uploaded' });
    }

    try {
        console.log(`[Upload] Handler reached for ID: ${id}, DocType: ${docType}`);
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');

        const doc = {
            type: (docType || 'UNCATEGORIZED').toUpperCase(),
            name: req.file.originalname,
            path: `/uploads/${req.file.filename}`,
            uploadedAt: new Date()
        };

        const result = await mongo.collection('kf_vendor').updateOne(
            { _id: new ObjectId(id), RECORD_TYPE: 'CONTRACT' },
            { $addToSet: { documents: doc }, $set: { updatedAt: new Date() } }
        );

        if (result.matchedCount === 0) {
            console.log(`[Upload] Error: No contract found with ID ${id}`);
            return res.status(404).json({ error: 'Contract not found' });
        }

        console.log(`[Upload] Success: Document added to contract ${id}`);
        res.json({ success: true, doc });
    } catch (error) {
        console.error('[Upload] Database/Server Error:', error);
        res.status(500).json({ error: 'Upload failed internally' });
    }
});

// Expert: Bidding on a contract
app.post('/api/expert/contracts/:id/bid', authenticateToken, async (req, res) => {
    if (req.user.role !== 'EXPERT') return res.status(403).json({ error: 'Expert access only' });
    const { id } = req.params;
    const { hours, message } = req.body;

    try {
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');
        const expert = await mongo.collection('kf_vendor').findOne({ email: req.user.email, RECORD_TYPE: 'EXPERT' });

        const bid = {
            expertId: expert._id.toString(),
            expertName: expert.name,
            hours: parseFloat(hours),
            message,
            timestamp: new Date()
        };

        await mongo.collection('kf_vendor').updateOne(
            { _id: new ObjectId(id), RECORD_TYPE: 'CONTRACT' },
            { $addToSet: { bidding_estimates: bid }, $set: { updatedAt: new Date() } }
        );
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Bidding failed' }); }
});

// Expert management endpoints
app.get('/api/experts/:id/performance', async (req, res) => {
    const { id } = req.params;
    try {
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');
        const expert = await mongo.collection('kf_vendor').findOne({ _id: new ObjectId(id), RECORD_TYPE: 'EXPERT' });
        if (!expert) return res.status(404).json({ error: 'Expert not found' });

        // Fetch all contracts for this expert
        const contracts = await mongo.collection('kf_vendor')
            .find({ RECORD_TYPE: 'CONTRACT', expertId: id })
            .toArray();

        // Calculate simple metrics
        const totalProjects = contracts.length;
        const completedProjects = contracts.filter(c => c.status === 'COMPLETED').length;
        const avgHours = totalProjects > 0 ? (contracts.reduce((acc, c) => acc + (c.completedHours || 0), 0) / totalProjects).toFixed(1) : 0;
        const avgRating = totalProjects > 0 ? (contracts.reduce((acc, c) => acc + (c.rating || 0), 0) / totalProjects).toFixed(1) : 0;

        // AI Evaluation
        const prompt = `You are an AI Performance Auditor. Evaluate this expert's performance based on their data.
        Expert Profile: ${JSON.stringify(expert)}
        Project History: ${JSON.stringify(contracts.map(c => ({
            name: c.targetName,
            status: c.status,
            actualHours: c.completedHours,
            totalEstimated: (c.estimates || []).reduce((acc, e) => acc + (parseFloat(e.hours) || 0), 0),
            discrepancyReason: c.discrepancy_reason,
            rating: c.rating
        })))}
        
        Compare the expert's actual output against estimations. 
        Analyze if discrepancies (delays) are justified by the reasons provided by the manager.
        Account for the "Quality Rating" (1-5 range).
        
        Return ONLY a JSON object:
        {
            "ai_grade": "A/B/C",
            "speed_score": 0-100,
            "quality_score": 0-100,
            "ai_insight": "Consolidated summary of why this expert is good/better, mention if they stay on budget/time.",
            "historical_timeline": ["Project Name: Outcome and Rating"]
        }`;

        let aiEvaluation;
        const groqClient = getGroq();
        if (groqClient) {
            const completion = await groqClient.chat.completions.create({
                messages: [{ role: "user", content: prompt }],
                model: "llama3-8b-8192",
                response_format: { type: "json_object" }
            });
            aiEvaluation = JSON.parse(completion.choices[0]?.message?.content);
        } else {
            // Mock evaluation
            aiEvaluation = {
                ai_grade: totalProjects > 5 ? "A" : "B",
                speed_score: 85,
                quality_score: 90,
                ai_insight: "Strong portfolio with consistent delivery. AI predicts 92% success rate for future agents.",
                historical_timeline: contracts.map(c => `${c.targetName}: ${c.status}`)
            };
        }

        res.json({
            expert_name: expert.name,
            metrics: {
                totalProjects,
                completedProjects,
                avgHours,
                successRate: totalProjects > 0 ? (completedProjects / totalProjects * 100).toFixed(0) : 100
            },
            ai_evaluation: aiEvaluation
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch performance data' });
    }
});

app.get('/api/experts', async (req, res) => {
    try {
        const mongo = await connectMongo();
        const experts = await mongo.collection('kf_vendor')
            .find({ RECORD_TYPE: 'EXPERT' })
            .toArray();
        res.json(experts);
    } catch (error) { res.status(500).json({ error: 'Failed to fetch experts' }); }
});

app.post('/api/admin/experts', authenticateToken, isAdmin, async (req, res) => {
    try {
        const mongo = await connectMongo();
        const newExpert = {
            ...req.body,
            RECORD_TYPE: 'EXPERT',
            createdAt: new Date()
        };
        const result = await mongo.collection('kf_vendor').insertOne(newExpert);
        res.json({ success: true, id: result.insertedId });
    } catch (error) { res.status(500).json({ error: 'Failed to add expert' }); }
});

app.put('/api/admin/experts/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    delete updateData._id;
    try {
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');
        await mongo.collection('kf_vendor').updateOne(
            { _id: new ObjectId(id), RECORD_TYPE: 'EXPERT' },
            { $set: { ...updateData, updatedAt: new Date() } }
        );
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to update expert' }); }
});

app.post('/api/admin/experts/:id/verify', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');
        await mongo.collection('kf_vendor').updateOne(
            { _id: new ObjectId(id), RECORD_TYPE: 'EXPERT' },
            { $set: { onboarding_status: 'ONBOARDED', updatedAt: new Date() } }
        );
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to verify expert' }); }
});

app.post('/api/admin/experts/:id/approve-step', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    const { step, projectIndex, approved } = req.body; // step: 'online_test', 'machine_test', 'dummy_projects'
    try {
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');
        const expert = await mongo.collection('kf_vendor').findOne({ _id: new ObjectId(id) });
        if (!expert) return res.status(404).json({ error: 'Expert not found' });

        let progress = expert.onboarding_progress;
        const newStatus = approved ? 'APPROVED' : 'REJECTED';

        if (step === 'dummy_projects') {
            progress.dummy_projects[projectIndex].status = newStatus;
        } else {
            progress[step].status = newStatus;
            // Unlock next step if approved
            if (approved && step === 'online_test') progress.machine_test.status = 'NOT_STARTED';
        }

        // Check if fully onboarded (all approved)
        let onboardingStatus = expert.onboarding_status;
        const allProjectsApproved = progress.dummy_projects.length === 3 && progress.dummy_projects.every(p => p.status === 'APPROVED');
        if (progress.online_test.status === 'APPROVED' && progress.machine_test.status === 'APPROVED' && allProjectsApproved) {
            onboardingStatus = 'ONBOARDED';
        }

        await mongo.collection('kf_vendor').updateOne(
            { _id: new ObjectId(id) },
            { $set: { onboarding_progress: progress, onboarding_status: onboardingStatus, updatedAt: new Date() } }
        );
        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update step status' });
    }
});

app.delete('/api/admin/experts/:id', authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        const mongo = await connectMongo();
        const { ObjectId } = require('mongodb');
        await mongo.collection('kf_vendor').deleteOne({ _id: new ObjectId(id), RECORD_TYPE: 'EXPERT' });
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete expert' }); }
});


// Admin: Get all requests
app.get('/api/admin/requests', authenticateToken, isAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT t.*, c.MAIN_CATEGORY, c.SUB_CATEGORY
            FROM AIA_TASK t
            LEFT JOIN KF_CATEGORY c ON t.MODULE_ID = c.ID
            WHERE t.AIA_TASK_TYPE = 'APP_REQUEST'
            ORDER BY t.AIA_CREATED_AT DESC
        `);
        res.json(rows);
    } catch (error) { console.error(error); res.status(500).json({ error: 'Database error' }); }
});

// Existing free-apps request logic...
app.post('/api/apps/request/generate-brd', async (req, res) => {
    const { categoryName, description } = req.body;
    if (!description || !categoryName) return res.status(400).json({ error: 'Description and category are required' });
    try {
        if (process.env.GROQ_API_KEY === 'your_groq_api_key_here' || !process.env.GROQ_API_KEY) {
            const mockBRD = `# Business Requirement Document: ${categoryName} App\n\n## 1. Executive Summary\nThis document outlines the requirements for a new application designed for ${categoryName}, focusing on: ${description}.\n\n## 2. Target Audience\nPrimary users in the ${categoryName} sector.\n\n## 3. Key Features\n- Automated Workflow for ${description}\n- Data Visualization Dashboard\n- Multi-user authentication\n\n## 4. Technical Constraints\nMust be web-based and scalable.`;
            return res.json({ brd: mockBRD });
        }
        const chatCompletion = await groq.chat.completions.create({
            messages: [
                { role: "system", content: "You are a professional Business Analyst. Generate a detailed Business Requirement Document (BRD) in Markdown format based on the business category and app description provided." },
                { role: "user", content: `Category: ${categoryName}\nApp Description: ${description}` }
            ],
            model: "llama3-8b-8192",
        });
        res.json({ brd: chatCompletion.choices[0]?.message?.content || 'Failed to generate BRD' });
    } catch (error) { console.error('LLM Error:', error); res.status(500).json({ error: 'Error generating BRD' }); }
});

app.post('/api/apps/request/save', authenticateToken, async (req, res) => {
    const { categoryId, appName, description, brd } = req.body;
    try {
        const [result] = await db.query(
            `INSERT INTO AIA_TASK 
            (MODULE_ID, AIA_TASK_NAME, AIA_TASK_DESCRIPTION, AIA_TASK_TYPE, AIA_STATUS, LLM_RESPONSE_TASK_DETAILS_JSON) 
            VALUES (?, ?, ?, 'APP_REQUEST', 'PENDING', ?)`,
            [categoryId, appName || 'Untitled App', description, brd]
        );
        res.json({ success: true, id: result.insertId });
    } catch (error) { console.error(error); res.status(500).json({ error: 'Database error while saving' }); }
});

app.get('/api/marketplace/apps', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.*, c.MAIN_CATEGORY, c.SUB_CATEGORY
            FROM APPLICATION_MAIN_LIST a
            LEFT JOIN CATEGORY_APP_MAPPING m ON a.ID = m.APP_ID
            LEFT JOIN KF_CATEGORY c ON m.CATEGORY_ID = c.ID
            ORDER BY a.APP_NAME
        `);
        res.json(rows);
    } catch (error) { console.error(error); res.status(500).json({ error: 'Database error' }); }
});

app.get('/api/marketplace/implementations', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                id as _id, 
                target_name as targetName, 
                expert_name as expertName, 
                status, 
                description, 
                completed_at as updatedAt 
            FROM aia_implementation_history 
            ORDER BY completed_at DESC 
            LIMIT 10
        `);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.get('/api/marketplace', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM AIA_AGENT WHERE IS_ACTIVE = "ACTIVE"');
        // If we want to link with expert, we can join here if schema allowed it. 
        // For now, let's assume experts are stored with the same name.
        res.json(rows);
    } catch (error) { console.error(error); res.status(500).json({ error: 'Database error' }); }
});

app.get('/api/case-studies', async (req, res) => {
    const { categoryId } = req.query;
    try {
        let sql = 'SELECT * FROM aia_case_studies';
        const params = [];
        if (categoryId) {
            sql += ' WHERE category_id = ?';
            params.push(categoryId);
        }
        sql += ' ORDER BY is_featured DESC, case_study_id DESC';
        const [rows] = await db.query(sql, params);
        res.json(rows);
    } catch (error) { console.error(error); res.status(500).json({ error: 'Database error' }); }
});

app.get('/api/categories/:id/job-roles', async (req, res) => {
    try {
        const [roles] = await db.query('SELECT * FROM aia_job_roles WHERE category_id = ?', [req.params.id]);

        // Enhance roles with their suggested agents
        for (let role of roles) {
            const [agents] = await db.query(`
                SELECT a.*, ja.automation_impact_percent
                FROM AIA_AGENT a
                JOIN aia_job_role_ai_agents ja ON a.AIA_AGENT_ID = ja.agent_id
                WHERE ja.job_role_id = ?
            `, [role.job_role_id]);
            role.suggestedAgents = agents;
        }

        res.json(roles.map(r => ({
            ...r,
            manual_tasks: typeof r.manual_tasks === 'string' ? JSON.parse(r.manual_tasks) : (Array.isArray(r.manual_tasks) ? r.manual_tasks : [])
        })));
    } catch (error) { console.error(error); res.status(500).json({ error: 'Database error' }); }
});

// Generate missing AI Agent for a job role using LLM
app.post('/api/ai-agents/generate-for-role', authenticateToken, async (req, res) => {
    const { roleId, roleName, categoryName } = req.body;
    if (!roleId || !roleName) return res.status(400).json({ error: 'Role details required' });

    try {
        const prompt = `You are an AI Architect. Create a highly specific and effective AI Agent to automate tasks for the job role: "${roleName}" in the "${categoryName}" industry.
        Return ONLY a JSON object with these fields:
        {
            "name": "Catchy Agent Name",
            "description": "Detailed capability description",
            "cost": 49.99,
            "type": "e.g. RPA, Conversational, Analytic",
            "usage": "Step by step usage instructions",
            "impact": 0.85 
        }
        The impact should be a float between 0 and 1 representing efficiency gain.`;

        let agentData;
        if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your_groq_api_key_here') {
            const chatCompletion = await groq.chat.completions.create({
                messages: [{ role: "user", content: prompt }],
                model: "llama3-8b-8192",
                response_format: { type: "json_object" }
            });
            agentData = JSON.parse(chatCompletion.choices[0]?.message?.content);
        } else {
            // Mock data if no key
            agentData = {
                name: `${roleName} Automator`,
                description: `Autonomous assistant specialized for ${roleName} tasks.`,
                cost: 99.00,
                type: "Generative AI",
                usage: "Integrate with existing workflow via API.",
                impact: 0.75
            };
        }

        // Fetch category details for mandatory fields
        const [[category]] = await db.query('SELECT MAIN_CATEGORY, SUB_CATEGORY FROM KF_CATEGORY WHERE ID = (SELECT category_id FROM aia_job_roles WHERE job_role_id = ?)', [roleId]);
        const mainCat = category?.MAIN_CATEGORY || 'General';
        const subCat = category?.SUB_CATEGORY || 'General';

        // Check if agent already exists
        const [[existingAgent]] = await db.query('SELECT AIA_AGENT_ID FROM AIA_AGENT WHERE AIA_AGENT_NAME = ?', [agentData.name]);
        let newAgentId;
        if (existingAgent) {
            newAgentId = existingAgent.AIA_AGENT_ID;
            // Check if mapping also exists
            const [[existingMapping]] = await db.query('SELECT job_role_ai_agent_id FROM aia_job_role_ai_agents WHERE job_role_id = ? AND agent_id = ?', [roleId, newAgentId]);
            if (existingMapping) {
                return res.status(400).json({ error: 'Agent already exists and is mapped to this role' });
            }
        } else {
            // 1. Insert into AIA_AGENT
            const [agentResult] = await db.query(
                `INSERT INTO AIA_AGENT (AIA_AGENT_NAME, FUNCTIONALITY_DESCRIPTION, TYPICAL_COST_PER_MONTH_USD, AIA_AGENT_TYPE, \`USAGE\`, BUS_CATEGORY, APP_CATEGORY, APP_SUB_CATEGORY, \`DESC\`) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [agentData.name, agentData.description, agentData.cost, agentData.type, agentData.usage, mainCat, mainCat, subCat, agentData.description]
            );
            newAgentId = agentResult.insertId;
        }

        // Fetch role's manual hours for projection
        const [[role]] = await db.query('SELECT manual_hours_per_week FROM aia_job_roles WHERE job_role_id = ?', [roleId]);
        const manualHours = role?.manual_hours_per_week || 40;
        const projectedHours = (manualHours * agentData.impact);

        // 2. Map to Job Role
        await db.query(
            `INSERT INTO aia_job_role_ai_agents (job_role_id, agent_id, automation_impact_percent, projected_ai_hours_per_week) 
             VALUES (?, ?, ?, ?)`,
            [roleId, newAgentId, agentData.impact * 100, projectedHours]
        );

        res.json({ success: true, agent: { ...agentData, id: newAgentId } });
    } catch (error) {
        console.error('Generation Error:', error);
        res.status(500).json({ error: 'Failed to generate and store AI Agent' });
    }
});

// Generate a draft list of job roles for a category using LLM
app.post('/api/job-roles/generate-draft', authenticateToken, async (req, res) => {
    const { categoryId, categoryName } = req.body;
    if (!categoryName) return res.status(400).json({ error: 'Category detail required' });

    try {
        const prompt = `Act as an AI Strategy Consultant specializing in Business Process Re-engineering and AI Automation. 
        Your goal is to identify a COMPREHENSIVE list of at least 15-20 common manual job roles for the industry niche: "${categoryName}". 
        DO NOT limit the response; identify every possible role that involves manual, repetitive, or administrative work.

        For each role you identify, provide:
        1. role_name (Professional title)
        2. manual_hours_per_week (Average manual effort, 20-40)
        3. average_monthly_salary_inr (Market benchmark for India)
        4. manual_tasks (A list of 4-6 specific repetitive tasks they perform)
        5. suggested_agents (A list of 2-3 AI Agents/Automations that can replace these tasks, each with name, description, and impact_percent 0-100)

        Return the results as a JSON array of objects.
        Return ONLY valid JSON. No conversational text.
        Make the list as long as possible (15+ roles).`;

        let draftRoles;
        const groqApiKey = process.env.GROQ_API_KEY;
        const geminiApiKey = process.env.GEMINI_API_KEY;

        console.log("--- AI Generation Request ---");
        console.log("Category:", categoryName);
        console.log("Groq Key Status:", (groqApiKey && !groqApiKey.includes('your_')) ? "LOADED" : "MISSING/PLACEHOLDER");
        console.log("Gemini Key Status:", (geminiApiKey && !geminiApiKey.length > 20) ? "MISSING/PLACEHOLDER" : "LOADED");

        // 1. Try Groq
        const groqClient = getGroq();
        if (groqClient) {
            console.log("Attempting with Groq (Llama 3)...");
            try {
                const chatCompletion = await groqClient.chat.completions.create({
                    messages: [{ role: "user", content: prompt }],
                    model: "llama3-8b-8192",
                    temperature: 0.1
                });
                const text = chatCompletion.choices[0]?.message?.content;
                const match = text.match(/\[.*\]/s);
                if (match) {
                    draftRoles = JSON.parse(match[0]);
                    console.log(`Success: ${draftRoles.length} Roles generated via Groq`);
                }
            } catch (e) { console.error("Groq Attempt Failed:", e.message); }
        }

        // 2. Try Gemini
        if (!draftRoles && geminiApiKey && geminiApiKey.length > 20 && !geminiApiKey.includes('your_gemini_api')) {
            console.log("Attempting with Gemini (v1beta)...");
            try {
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { temperature: 0.1 }
                    })
                });
                const data = await response.json();
                if (data.error) throw new Error(data.error.message);

                const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text) {
                    const match = text.match(/\[[\s\S]*\]/);
                    if (match) {
                        draftRoles = JSON.parse(match[0]);
                        console.log(`Success with Gemini: Found ${draftRoles.length} roles`);
                    }
                }
            } catch (e) { console.error("Gemini Attempt Failed:", e.message); }
        }

        if (!draftRoles) {
            console.log("Both AI engines failed. Using expanded fallback data.");
            // Expanded Mock fallback if both fail
            draftRoles = [
                {
                    role_name: `${categoryName} Operations Manager`,
                    manual_hours_per_week: 40,
                    average_monthly_salary_inr: 55000,
                    manual_tasks: ["Data Entry", "Scheduling", "Inventory Tracking", "Team Coordination"],
                    suggested_agents: [{ name: "OpsAssistant", description: "Automates schedules and alerts", impact_percent: 65 }]
                },
                {
                    role_name: `${categoryName} Data Analyst`,
                    manual_hours_per_week: 35,
                    average_monthly_salary_inr: 45000,
                    manual_tasks: ["Report Generation", "Data Cleaning", "Competitor Analysis", "Excel updates"],
                    suggested_agents: [{ name: "DataInsight", description: "Autonomous data visualization", impact_percent: 80 }]
                },
                {
                    role_name: `Junior ${categoryName} Specialist`,
                    manual_hours_per_week: 40,
                    average_monthly_salary_inr: 30000,
                    manual_tasks: ["Client inquiries", "Form filing", "Documentation", "Research"],
                    suggested_agents: [{ name: "SupportBot", description: "Handles common queries", impact_percent: 70 }]
                },
                {
                    role_name: `${categoryName} Receptionist`,
                    manual_hours_per_week: 30,
                    average_monthly_salary_inr: 25000,
                    manual_tasks: ["Answering calls", "Greeting visitors", "Email management", "Scanning docs"],
                    suggested_agents: [{ name: "VoiceAgent", description: "AI Receptionist", impact_percent: 50 }]
                }
            ];
        }

        res.json(draftRoles);
    } catch (error) {
        console.error('Draft Gen Error:', error);
        res.status(500).json({ error: 'Failed to generate draft roles' });
    }
});

// Bulk Save Job Roles
app.post('/api/job-roles/bulk-save', authenticateToken, async (req, res) => {
    const { categoryId, roles } = req.body;
    if (!categoryId || !roles?.length) return res.status(400).json({ error: 'Missing data' });

    try {
        // Fetch category details for mandatory fields
        const [[category]] = await db.query('SELECT MAIN_CATEGORY, SUB_CATEGORY FROM KF_CATEGORY WHERE ID = ?', [categoryId]);
        const mainCat = category?.MAIN_CATEGORY || 'General';
        const subCat = category?.SUB_CATEGORY || 'General';

        for (let role of roles) {
            // Check if role already exists in this category
            const [[existingRole]] = await db.query('SELECT job_role_id FROM aia_job_roles WHERE category_id = ? AND role_name = ?', [categoryId, role.role_name]);
            let newRoleId;

            if (existingRole) {
                newRoleId = existingRole.job_role_id;
                // Update existing role with potentially new tasks/salary
                await db.query(
                    'UPDATE aia_job_roles SET manual_hours_per_week = ?, average_monthly_salary_inr = ?, manual_tasks = ? WHERE job_role_id = ?',
                    [role.manual_hours_per_week, role.average_monthly_salary_inr, JSON.stringify(role.manual_tasks || []), newRoleId]
                );
            } else {
                const [roleResult] = await db.query(
                    'INSERT INTO aia_job_roles (category_id, role_name, department, manual_hours_per_week, average_monthly_salary_inr, manual_tasks, category) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [categoryId, role.role_name, 'Operations', role.manual_hours_per_week, role.average_monthly_salary_inr, JSON.stringify(role.manual_tasks || []), mainCat]
                );
                newRoleId = roleResult.insertId;
            }

            // Also save suggested agents if they exist in draft
            if (role.suggested_agents?.length > 0) {
                for (let agent of role.suggested_agents) {
                    // Reuse agent if exists by name
                    const [[existingAgent]] = await db.query('SELECT AIA_AGENT_ID FROM AIA_AGENT WHERE AIA_AGENT_NAME = ?', [agent.name]);
                    let newAgentId;

                    if (existingAgent) {
                        newAgentId = existingAgent.AIA_AGENT_ID;
                    } else {
                        const [agentResult] = await db.query(
                            'INSERT INTO AIA_AGENT (AIA_AGENT_NAME, FUNCTIONALITY_DESCRIPTION, TYPICAL_COST_PER_MONTH_USD, AIA_AGENT_TYPE, `USAGE`, BUS_CATEGORY, APP_CATEGORY, APP_SUB_CATEGORY, `DESC`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                            [agent.name, agent.description, 49.00, 'Generative AI', 'Autogenerated via Industry Draft', mainCat, mainCat, subCat, agent.description]
                        );
                        newAgentId = agentResult.insertId;
                    }

                    // Check if mapping already exists to prevent duplicates in mapping table
                    const [[existingMapping]] = await db.query('SELECT job_role_ai_agent_id FROM aia_job_role_ai_agents WHERE job_role_id = ? AND agent_id = ?', [newRoleId, newAgentId]);
                    if (!existingMapping) {
                        const projectedHours = (role.manual_hours_per_week * (agent.impact_percent / 100));
                        await db.query(
                            'INSERT INTO aia_job_role_ai_agents (job_role_id, agent_id, automation_impact_percent, projected_ai_hours_per_week) VALUES (?, ?, ?, ?)',
                            [newRoleId, newAgentId, agent.impact_percent, projectedHours]
                        );
                    }
                }
            }
        }
        res.json({ success: true });
    } catch (error) {
        console.error('Bulk Save Error:', error);
        res.status(500).json({ error: 'Failed to save roles and agents' });
    }
});

// Add a single manual job role
app.post('/api/job-roles', authenticateToken, async (req, res) => {
    const { categoryId, role_name, manual_hours_per_week, average_monthly_salary_inr, manual_tasks } = req.body;
    if (!categoryId || !role_name) return res.status(400).json({ error: 'Missing role data' });

    try {
        // Deduplication for single add
        const [[existing]] = await db.query('SELECT job_role_id FROM aia_job_roles WHERE category_id = ? AND role_name = ?', [categoryId, role_name]);
        if (existing) return res.status(400).json({ error: 'Role already exists in this category' });

        // Fetch category details
        const [[category]] = await db.query('SELECT MAIN_CATEGORY FROM KF_CATEGORY WHERE ID = ?', [categoryId]);
        const mainCat = category?.MAIN_CATEGORY || 'General';

        const [result] = await db.query(
            'INSERT INTO aia_job_roles (category_id, role_name, department, manual_hours_per_week, average_monthly_salary_inr, manual_tasks, category) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [categoryId, role_name, 'Operations', manual_hours_per_week, average_monthly_salary_inr, JSON.stringify(manual_tasks || []), mainCat]
        );
        res.json({ success: true, roleId: result.insertId });
    } catch (error) {
        console.error('Add Role Error:', error);
        res.status(500).json({ error: 'Failed to add job role' });
    }
});

// Admin: Edit Job Role
app.put('/api/admin/job-roles/:id', authenticateToken, isAdmin, async (req, res) => {
    const { role_name, manual_hours_per_week, average_monthly_salary_inr, manual_tasks } = req.body;
    try {
        await db.query(
            'UPDATE aia_job_roles SET role_name = ?, manual_hours_per_week = ?, average_monthly_salary_inr = ?, manual_tasks = ? WHERE job_role_id = ?',
            [role_name, manual_hours_per_week, average_monthly_salary_inr, JSON.stringify(manual_tasks || []), req.params.id]
        );
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Update failed' }); }
});

// Admin: Delete Job Role
app.delete('/api/admin/job-roles/:id', authenticateToken, isAdmin, async (req, res) => {
    try {
        // Also delete mappings
        await db.query('DELETE FROM aia_job_role_ai_agents WHERE job_role_id = ?', [req.params.id]);
        await db.query('DELETE FROM aia_job_roles WHERE job_role_id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Delete failed' }); }
});

// Generate suggested apps for a category using LLM
app.post('/api/apps/suggest-for-category', async (req, res) => {
    const { categoryName } = req.body;
    if (!categoryName) return res.status(400).json({ error: 'Category name required' });

    const prompt = `Act as a Software Architect. Suggest 4 unique and essential operational software applications (e.g., ERP, CRM, POS, specialized tools) specifically for a business in the "${categoryName}" industry. 
    Each application should solve a real-world problem in this niche.
    Return ONLY a JSON array of objects with these fields:
    [
        {
            "APP_NAME": "Catchy App Name",
            "DESCRIPTION": "Brief 1-sentence description of the problem it solves and key features.",
            "ESTIMATED_IMPACT": "e.g. 30% reduction in manual tracking"
        }
    ]
    No conversational text.`;

    try {
        let suggestedApps;
        const groqClient = getGroq();
        if (groqClient) {
            try {
                const completion = await groqClient.chat.completions.create({
                    messages: [{ role: "user", content: prompt }],
                    model: "llama3-8b-8192",
                    temperature: 0.1,
                    response_format: { type: "json_object" }
                });
                const text = completion.choices[0]?.message?.content;
                const match = text.match(/\[.*\]/s);
                if (match) suggestedApps = JSON.parse(match[0]);
            } catch (e) { console.error("Groq Suggested Apps Error:", e.message); }
        }

        if (!suggestedApps) {
            // Fallback for demo
            suggestedApps = [
                { APP_NAME: `${categoryName} ERP Lite`, DESCRIPTION: "Unified dashboard for managing operations and resource planning.", ESTIMATED_IMPACT: "40% efficiency gain" },
                { APP_NAME: `${categoryName} Smart CRM`, DESCRIPTION: "Track customer interactions and automate follow-ups specialized for this niche.", ESTIMATED_IMPACT: "25% lead increase" },
                { APP_NAME: "Digital Inventory Hub", DESCRIPTION: "Real-time tracking of assets and supplies with automated re-ordering.", ESTIMATED_IMPACT: "90% accuracy" },
                { APP_NAME: "Workflow Automator Pro", DESCRIPTION: "Connects fragmented manual processes into a single automated pipeline.", ESTIMATED_IMPACT: "15 hours saved/week" }
            ];
        }
        res.json(suggestedApps);
    } catch (error) {
        console.error('App Suggestion Error:', error);
        res.status(500).json({ error: 'Failed to generate suggestions' });
    }
});

// Debug endpoint to check keys
app.get('/api/debug/keys', (req, res) => {
    res.json({
        groq: !!process.env.GROQ_API_KEY && !process.env.GROQ_API_KEY.includes('your_'),
        gemini: !!process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes('your_'),
        node_version: process.version
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
