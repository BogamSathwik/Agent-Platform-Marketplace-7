const db = require('./db');

async function initCrmDatabase() {
    console.log("Checking/Creating CRM Tables...");

    // 1. outreach_emails
    try {
        await db.query(`CREATE TABLE IF NOT EXISTS outreach_emails (
            id INT AUTO_INCREMENT PRIMARY KEY,
            contact_name VARCHAR(255),
            contact_email VARCHAR(255) NOT NULL,
            college_name VARCHAR(255),
            students_count INT,
            website VARCHAR(255),
            subject VARCHAR(255),
            body TEXT,
            message_id VARCHAR(255),
            sent_at DATETIME,
            last_followup_at DATETIME,
            status ENUM('sent', 'replied', 'closed') DEFAULT 'sent',
            sent_count INT DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        console.log("Table 'outreach_emails' ready.");
    } catch (err) {
        console.warn("[DB Init Notice] outreach_emails table setup skipped:", err.message);
    }

    // 2. icm_crm_replies
    try {
        await db.query(`CREATE TABLE IF NOT EXISTS icm_crm_replies (
            id INT AUTO_INCREMENT PRIMARY KEY,
            college_id INT,
            channel VARCHAR(50) DEFAULT 'email',
            sender_email VARCHAR(255),
            subject VARCHAR(255),
            body TEXT,
            received_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        console.log("Table 'icm_crm_replies' ready.");
    } catch (err) {
        console.warn("[DB Init Notice] icm_crm_replies table setup skipped:", err.message);
    }

    // 3. system_state
    try {
        await db.query(`CREATE TABLE IF NOT EXISTS system_state (
            key_name VARCHAR(255) PRIMARY KEY,
            key_value TEXT,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )`);
        console.log("Table 'system_state' ready.");

        // Initialize system_state with last_imap_check if not exists
        await db.query(`INSERT IGNORE INTO system_state (key_name, key_value) VALUES ('last_imap_check', ?)`, [new Date().toISOString()]);
    } catch (err) {
        console.warn("[DB Init Notice] system_state table setup skipped (will fallback to MongoDB):", err.message);
    }

    // 4. icm_crm_templates
    try {
        await db.query(`CREATE TABLE IF NOT EXISTS icm_crm_templates (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100),
            intent_type VARCHAR(50),
            subject_template VARCHAR(255),
            body_template TEXT
        )`);
        console.log("Table 'icm_crm_templates' ready.");

        // Seed templates if empty
        const [temps] = await db.query('SELECT COUNT(*) as count FROM icm_crm_templates');
        if (temps[0].count === 0) {
            await db.query(`INSERT INTO icm_crm_templates (name, intent_type, subject_template, body_template) VALUES 
                ('Standard Interest Reply', 'interested', 'Re: Collaboration Inquiry', 'Thank you for your interest. Please find the brochure attached. Would you like to schedule a call?'),
                ('FAQ Default Answer', 'question', 'Re: Collaboration Inquiry', 'Thanks for your query. Yes, our program focuses primarily on IT seminars and US real-world project training. We can discuss fees and schedules on a quick brief.'),
                ('Deferred Catch-up', 'later', 'Re: Checking In', 'Hello! Reaching back out since you mentioned you were busy previously. Are you open to discussing the collaboration now?')`);
            console.log("CRM Templates seeded.");
        }
    } catch (err) {
        console.warn("[DB Init Notice] icm_crm_templates table setup skipped:", err.message);
    }

    // 5. agent_recommendations
    try {
        await db.query(`CREATE TABLE IF NOT EXISTS agent_recommendations (
            id INT AUTO_INCREMENT PRIMARY KEY,
            workflow_id VARCHAR(100) NOT NULL,
            agent_id VARCHAR(100),
            category VARCHAR(100),
            workflow_completion_score INT DEFAULT 0,
            orchestration_completion_score INT DEFAULT 0,
            best_practice_score INT DEFAULT 0,
            recommended_workflows JSON,
            recommended_orchestrations JSON,
            score_reasons JSON,
            status ENUM('PENDING', 'APPROVED', 'ACTIVATED', 'DISMISSED') DEFAULT 'PENDING',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )`);
        console.log("Table 'agent_recommendations' ready.");
    } catch (err) {
        console.warn("[DB Init Notice] agent_recommendations table setup skipped:", err.message);
    }

    console.log("CRM Database Initialization check completed.");
}

module.exports = { initCrmDatabase };

