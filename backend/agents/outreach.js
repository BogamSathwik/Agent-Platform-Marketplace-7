const nodemailer = require('nodemailer');
const db = require('../db');
const { v4: uuidv4 } = require('uuid');

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

// Verify SMTP connection
transporter.verify((error) => {
    if (error) {
        console.error("Nodemailer SMTP Error:", error.message);
    } else {
        console.log("Email Server is ready to send messages");
    }
});

function getEmailTemplate(collegeName) {
    return `Dear Admissions Team at ${collegeName},

We are reaching out from ICM Education regarding potential collaboration opportunities for your students. We would love to discuss how our programs can benefit your institution.

Best regards,
ICM Education Team`;
}

async function sendEmail(outreachId, customMessage) {
    console.log(`[Outreach] Initiating sendEmail for Outreach ID: ${outreachId}`);
    try {
        const [rows] = await db.query(`SELECT * FROM outreach_emails WHERE id = ?`, [outreachId]);
        if (rows.length === 0) {
            console.error(`[Outreach] Error: Outreach ID ${outreachId} not found in DB`);
            throw new Error("Outreach entry not found");
        }
        const college = rows[0];
        console.log(`[Outreach] Sending to: ${college.contact_name} <${college.contact_email}>`);

        if (!college.contact_email || college.contact_email.trim() === '') {
            console.error(`[Outreach] Failed: ${college.college_name} has no email address.`);
            throw new Error("Target has no email address");
        }

        const message = customMessage || college.body || getEmailTemplate(college.college_name);
        const subject = college.subject || `Collaboration Inquiry - ${college.college_name}`;

        // Generate unique Message-ID
        const domain = (process.env.SMTP_USER || 'crm').split('@')[1] || 'icm-crm.com';
        const customMessageId = `<${uuidv4()}@${domain}>`;

        console.log(`[Outreach] Nodemailer attempting to send to ${college.contact_email}...`);

        const info = await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: college.contact_email,
            subject: subject,
            text: message,
            messageId: customMessageId
        });

        const actualMessageId = info.messageId || customMessageId;
        console.log(`[Outreach] Success! Message ID: ${actualMessageId}`);

        // Update outreach_emails
        await db.query(
            `UPDATE outreach_emails 
             SET message_id = ?, sent_at = CURRENT_TIMESTAMP, sent_count = sent_count + 1, status = 'sent' 
             WHERE id = ?`,
            [actualMessageId, outreachId]
        );

        // Save into icm_crm_replies (treated as outgoing for history)
        await db.query(
            `INSERT INTO icm_crm_replies (college_id, channel, sender_email, subject, body) 
             VALUES (?, 'email', ?, ?, ?)`,
            [outreachId, process.env.SMTP_USER, subject, message]
        );

        console.log(`[Outreach] Database updated. Email sent to ${college.contact_email}`);
        return { success: true, messageId: actualMessageId };
    } catch (error) {
        console.error(`[Outreach] Error sending email to ${outreachId}:`, error.message);
        return { success: false, error: error.message };
    }
}

async function sendBulkEmails(collegeIds, customMessage) {
    const results = [];
    for (const id of collegeIds) {
        // Send delay: 1-2 seconds per email
        await sleep(1000 + Math.random() * 1000);
        const res = await sendEmail(id, customMessage);
        results.push({ id, ...res });
    }
    return results;
}

async function runAutoResendLogic() {
    console.log("Running Auto-Followup Logic (7-day gap check)...");
    try {
        const [targets] = await db.query(`
            SELECT id, college_name, contact_email, body, subject, sent_count
            FROM outreach_emails
            WHERE status = 'sent'
            AND (
                (last_followup_at IS NULL AND sent_at < DATE_SUB(NOW(), INTERVAL 7 DAY))
                OR
                (last_followup_at IS NOT NULL AND last_followup_at < DATE_SUB(NOW(), INTERVAL 7 DAY))
            )
            AND (last_followup_at IS NULL OR last_followup_at < DATE_SUB(NOW(), INTERVAL 24 HOUR))
            AND sent_count < 3
            LIMIT 50
        `);

        console.log(`[Followup] Found ${targets.length} targets for 7-day follow-up resending.`);

        for (const target of targets) {
            await sleep(1000 + Math.random() * 1000);

            console.log(`[Followup] Resending to ${target.contact_email} (Attempt ${target.sent_count + 1})`);

            await db.query(
                `UPDATE outreach_emails SET last_followup_at = CURRENT_TIMESTAMP WHERE id = ?`,
                [target.id]
            );

            const res = await sendEmail(target.id, target.body);
            if (!res.success) {
                console.error(`[Followup] Failed to send followup to ${target.id}: ${res.error}`);
            }
        }
    } catch (err) {
        console.error("Auto Followup Error:", err.message);
    }
}

module.exports = { sendEmail, sendBulkEmails, runAutoResendLogic };
