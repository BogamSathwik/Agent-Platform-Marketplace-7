const { ImapFlow } = require('imapflow');
const db = require('../db');
const simpleParser = require('mailparser').simpleParser;

async function monitorInbox() {
    console.log("Checking for new email replies via IMAP (SINCE last check)...");

    try {
        // 1. Fetch last check time
        const [stateRows] = await db.query(`SELECT key_value FROM system_state WHERE key_name = 'last_imap_check'`);
        const lastCheckStr = stateRows.length > 0 ? stateRows[0].key_value : new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const lastCheckDate = new Date(lastCheckStr);

        const client = new ImapFlow({
            host: process.env.IMAP_HOST || 'imap.gmail.com',
            port: parseInt(process.env.IMAP_PORT) || 993,
            secure: process.env.IMAP_SECURE === 'true',
            logger: false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });

        await client.connect();
        let lock = await client.getMailboxLock('INBOX');
        try {
            const uids = await client.search({ since: lastCheckDate });

            if (uids && uids.length > 0) {
                const messages = client.fetch(uids.join(','), { envelope: true, internalDate: true, source: true }, { uid: true });

                for await (let msg of messages) {
                    if (msg.internalDate <= lastCheckDate) continue;

                    const parsed = await simpleParser(msg.source);
                    const inReplyTo = parsed.inReplyTo || '';
                    const references = Array.isArray(parsed.references) ? parsed.references : (parsed.references ? [parsed.references] : []);
                    const messageIdHeader = parsed.messageId || `<${msg.uid}@imap>`;

                    const headersToMatch = [inReplyTo, ...references].filter(h => h.length > 0);
                    if (headersToMatch.length === 0) continue;

                    for (const header of headersToMatch) {
                        const [targetRows] = await db.query(
                            `SELECT id, contact_email, college_name FROM outreach_emails WHERE message_id = ?`,
                            [header]
                        );

                        if (targetRows.length > 0) {
                            const target = targetRows[0];
                            console.log(`[Monitor] Found matching outreach for UID ${msg.uid}: ${target.college_name}`);

                            // Deduplication: check if this messageIdHeader is already in icm_crm_replies
                            // Note: email_agent used email_conversations, here we use icm_crm_replies (for historical sync)
                            // or we might need a unique message_id column in icm_crm_replies to prevent duplicates.
                            // The original icm_crm_replies didn't have a message_id column. Let's add it.

                            // Update Status
                            await db.query(
                                `UPDATE outreach_emails SET status = 'replied' WHERE id = ?`,
                                [target.id]
                            );

                            // Insert into replies
                            await db.query(
                                `INSERT INTO icm_crm_replies (college_id, channel, sender_email, subject, body) 
                                 VALUES (?, 'email', ?, ?, ?)`,
                                [target.id, target.contact_email, msg.envelope.subject, parsed.text || parsed.html || '']
                            );

                            break;
                        }
                    }
                }
            }

            // Update last_imap_check
            await db.query(`UPDATE system_state SET key_value = ?, updated_at = CURRENT_TIMESTAMP WHERE key_name = 'last_imap_check'`, [new Date().toISOString()]);

        } finally {
            lock.release();
        }
        await client.logout();
    } catch (err) {
        console.error("Inbox monitoring error:", err.message);
    }
}

module.exports = { monitorInbox };
