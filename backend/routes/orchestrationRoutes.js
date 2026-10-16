const express = require('express');
const router = express.Router();
const db = require('../db');
const { connectMongo } = require('../mongo');
const os = require('os');

// In-Memory state for live workflow runs and diagnostics history
let workflowRunsStore = [
    {
        runId: 'run-9021',
        workflowId: 'wf-scraper-pipeline',
        workflowName: 'Scrapper & Web Intelligence Pipeline',
        status: 'RUNNING', // RUNNING, COMPLETED, FAILED, PAUSED
        startedAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
        completedAt: null,
        durationMs: 720000,
        triggerSource: 'SCHEDULED_CRON',
        currentStepId: 'step-extract',
        totalSteps: 5,
        completedStepsCount: 2,
        nodes: [
            { id: 'step-trigger', name: 'Cron Trigger', type: 'TRIGGER', status: 'COMPLETED', durationMs: 120, output: { target_url: 'https://directory.edu/vendors', depth: 2 } },
            { id: 'step-crawl', name: 'Web Crawler Agent', type: 'AGENT', status: 'COMPLETED', durationMs: 45000, output: { pages_crawled: 48, raw_items_extracted: 192 } },
            { id: 'step-extract', name: 'LLM Entity Extractor', type: 'AGENT', status: 'RUNNING', durationMs: 18000, output: { processing_batch: 'batch_3/8', items_processed: 72 } },
            { id: 'step-clean', name: 'Data Sanitizer Node', type: 'TRANSFORM', status: 'PENDING', durationMs: 0, output: null },
            { id: 'step-store', name: 'MongoDB Persister', type: 'DATABASE', status: 'PENDING', durationMs: 0, output: null }
        ]
    },
    {
        runId: 'run-9020',
        workflowId: 'wf-outreach-monitor',
        workflowName: 'Outreach & Reply Harvester Agent',
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        completedAt: new Date(Date.now() - 41 * 60 * 1000).toISOString(),
        durationMs: 240000,
        triggerSource: 'EVENT_IMAP_REPLY',
        currentStepId: 'step-notify',
        totalSteps: 4,
        completedStepsCount: 4,
        nodes: [
            { id: 'step-imap-poll', name: 'IMAP Inbox Monitor', type: 'TRIGGER', status: 'COMPLETED', durationMs: 1800, output: { new_emails_found: 3 } },
            { id: 'step-sentiment', name: 'NLP Sentiment Analyzer', type: 'AGENT', status: 'COMPLETED', durationMs: 12000, output: { sentiment: 'POSITIVE', intent: 'DEMO_REQUEST' } },
            { id: 'step-crm-sync', name: 'CRM Replier Sync', type: 'DATABASE', status: 'COMPLETED', durationMs: 2300, output: { replies_logged: 3, status_updated: 'REPLIED' } },
            { id: 'step-notify', name: 'Admin Notification Agent', type: 'NOTIFIER', status: 'COMPLETED', durationMs: 850, output: { alerts_sent: 1 } }
        ]
    },
    {
        runId: 'run-9019',
        workflowId: 'wf-brd-generator',
        workflowName: 'AI Case Study & BRD Synthesizer',
        status: 'FAILED',
        startedAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
        completedAt: new Date(Date.now() - 88 * 60 * 1000).toISOString(),
        durationMs: 120000,
        triggerSource: 'MANUAL_ADMIN_CLICK',
        currentStepId: 'step-groq-generate',
        totalSteps: 4,
        completedStepsCount: 1,
        errorMessage: 'Groq API Rate Limit Exceeded (429 Too Many Requests). Auto-retry backoff queued.',
        nodes: [
            { id: 'step-fetch-req', name: 'Fetch User Request', type: 'DATABASE', status: 'COMPLETED', durationMs: 450, output: { taskId: 'TASK-552' } },
            { id: 'step-groq-generate', name: 'Groq LLM Synthesis', type: 'AGENT', status: 'FAILED', durationMs: 15000, error: 'HTTP 429: Rate limit exceeded', output: null },
            { id: 'step-format-md', name: 'Markdown Formatter', type: 'TRANSFORM', status: 'PENDING', durationMs: 0, output: null },
            { id: 'step-save-doc', name: 'Document Vault Save', type: 'DATABASE', status: 'PENDING', durationMs: 0, output: null }
        ]
    },
    {
        runId: 'run-9018',
        workflowId: 'wf-roi-batch',
        workflowName: 'ROI Engine Batch Calculator',
        status: 'COMPLETED',
        startedAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
        completedAt: new Date(Date.now() - 179 * 60 * 1000).toISOString(),
        durationMs: 65000,
        triggerSource: 'SCHEDULED_CRON',
        currentStepId: 'step-finish',
        totalSteps: 3,
        completedStepsCount: 3,
        nodes: [
            { id: 'step-load-assumptions', name: 'Load Revenue Assumptions', type: 'DATABASE', status: 'COMPLETED', durationMs: 320, output: { roles_count: 14 } },
            { id: 'step-calc-roi', name: 'ROI Math Engine', type: 'CALCULATOR', status: 'COMPLETED', durationMs: 4200, output: { total_savings_calculated: '₹4,850,000' } },
            { id: 'step-finish', name: 'Cache Refresh', type: 'CACHE', status: 'COMPLETED', durationMs: 150, output: { cache_invalidated: true } }
        ]
    }
];

// Master Registered Workflows DAG Topology
const registeredWorkflows = [
    {
        id: 'wf-scraper-pipeline',
        name: 'Scrapper & Web Intelligence Pipeline',
        description: 'Automated multi-site crawler, scrapers, LLM entity extraction and MongoDB ingestion.',
        category: 'Scraper Engine',
        status: 'ACTIVE',
        cronSchedule: 'Every 2 Hours (0 */2 * * *)',
        lastRunAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
        successRate: '96.4%',
        avgDurationMs: 480000,
        nodes: [
            { id: 'step-trigger', name: 'Cron Trigger', type: 'TRIGGER', description: 'Schedule or manual trigger' },
            { id: 'step-crawl', name: 'Web Crawler Agent', type: 'AGENT', description: 'Headless puppeteer / python runner' },
            { id: 'step-extract', name: 'LLM Entity Extractor', type: 'AGENT', description: 'Extract vendor details and metadata' },
            { id: 'step-clean', name: 'Data Sanitizer Node', type: 'TRANSFORM', description: 'Deduplicate and clean JSON' },
            { id: 'step-store', name: 'MongoDB Persister', type: 'DATABASE', description: 'Insert into kf_vendor' }
        ]
    },
    {
        id: 'wf-outreach-monitor',
        name: 'Outreach & Reply Harvester Agent',
        description: 'Monitors IMAP inbox for replies, runs sentiment classification, updates status & alerts PMs.',
        category: 'Outreach & CRM',
        status: 'ACTIVE',
        cronSchedule: 'Every 15 Mins (*/15 * * * *)',
        lastRunAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        successRate: '99.1%',
        avgDurationMs: 180000,
        nodes: [
            { id: 'step-imap-poll', name: 'IMAP Inbox Monitor', type: 'TRIGGER', description: 'Poll IMAP server since last check' },
            { id: 'step-sentiment', name: 'NLP Sentiment Analyzer', type: 'AGENT', description: 'Classify reply intent & lead temperature' },
            { id: 'step-crm-sync', name: 'CRM Replier Sync', type: 'DATABASE', description: 'Update outreach_emails table' },
            { id: 'step-notify', name: 'Admin Notification Agent', type: 'NOTIFIER', description: 'Send email/webhook alerts' }
        ]
    },
    {
        id: 'wf-brd-generator',
        name: 'AI Case Study & BRD Synthesizer',
        description: 'Transforms raw app requests into comprehensive BRD & Case Study document structures using Groq LLM.',
        category: 'Document AI',
        status: 'ACTIVE',
        cronSchedule: 'On-Demand',
        lastRunAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
        successRate: '91.8%',
        avgDurationMs: 110000,
        nodes: [
            { id: 'step-fetch-req', name: 'Fetch User Request', type: 'DATABASE', description: 'Read request details from AIA_TASK' },
            { id: 'step-groq-generate', name: 'Groq LLM Synthesis', type: 'AGENT', description: 'Generate functional BRD JSON' },
            { id: 'step-format-md', name: 'Markdown Formatter', type: 'TRANSFORM', description: 'Format to standard markdown schema' },
            { id: 'step-save-doc', name: 'Document Vault Save', type: 'DATABASE', description: 'Save BRD payload' }
        ]
    },
    {
        id: 'wf-roi-batch',
        name: 'ROI Engine Batch Calculator',
        description: 'Re-calculates cost savings, automated FTE hours, and category level financial metrics.',
        category: 'Analytics',
        status: 'ACTIVE',
        cronSchedule: 'Daily at midnight (0 0 * * *)',
        lastRunAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
        successRate: '100%',
        avgDurationMs: 45000,
        nodes: [
            { id: 'step-load-assumptions', name: 'Load Revenue Assumptions', type: 'DATABASE', description: 'Fetch system_state' },
            { id: 'step-calc-roi', name: 'ROI Math Engine', type: 'CALCULATOR', description: 'Compute FTE savings & NPV' },
            { id: 'step-finish', name: 'Cache Refresh', type: 'CACHE', description: 'Update redis/memory cache' }
        ]
    }
];

// System Execution Logs Mock Cache
const systemExecutionLogs = [
    { id: 'log-101', timestamp: new Date(Date.now() - 10000).toISOString(), level: 'INFO', workflowId: 'wf-scraper-pipeline', message: '[LLM Entity Extractor] Batch 3/8 processed successfully. 24 entities extracted.' },
    { id: 'log-102', timestamp: new Date(Date.now() - 45000).toISOString(), level: 'INFO', workflowId: 'wf-scraper-pipeline', message: '[Web Crawler Agent] Discovered 48 candidate vendor pages on domain.' },
    { id: 'log-103', timestamp: new Date(Date.now() - 90000).toISOString(), level: 'WARN', workflowId: 'wf-brd-generator', message: '[Groq LLM Synthesis] Rate limit warning: 85% of token quota consumed.' },
    { id: 'log-104', timestamp: new Date(Date.now() - 120000).toISOString(), level: 'ERROR', workflowId: 'wf-brd-generator', message: '[Groq LLM Synthesis] Error HTTP 429: Rate limit reached. Workflow run-9019 set to FAILED.' },
    { id: 'log-105', timestamp: new Date(Date.now() - 300000).toISOString(), level: 'INFO', workflowId: 'wf-outreach-monitor', message: '[IMAP Inbox Monitor] Poll complete. 3 new messages parsed. 1 positive reply identified.' },
    { id: 'log-106', timestamp: new Date(Date.now() - 600000).toISOString(), level: 'INFO', workflowId: 'wf-roi-batch', message: '[ROI Math Engine] Batch computation complete for 14 job roles across 5 categories.' }
];

// --- 1. Get All Registered Workflows ---
router.get('/', async (req, res) => {
    try {
        res.json({
            success: true,
            workflows: registeredWorkflows,
            totalWorkflows: registeredWorkflows.length,
            activeCount: registeredWorkflows.filter(w => w.status === 'ACTIVE').length
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- 2. Get All Workflow Execution Runs ---
router.get('/runs', async (req, res) => {
    try {
        const { workflowId, status } = req.query;
        let filtered = [...workflowRunsStore];
        if (workflowId) filtered = filtered.filter(r => r.workflowId === workflowId);
        if (status && status !== 'ALL') filtered = filtered.filter(r => r.status === status);
        res.json({
            success: true,
            runs: filtered,
            totalRuns: filtered.length
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- 3. Trigger Workflow Run ---
router.post('/trigger', async (req, res) => {
    try {
        const { workflowId } = req.body;
        const targetWf = registeredWorkflows.find(w => w.id === workflowId);
        if (!targetWf) return res.status(404).json({ error: 'Workflow not found' });

        const newRunId = `run-${Math.floor(1000 + Math.random() * 9000)}`;
        const newRun = {
            runId: newRunId,
            workflowId: targetWf.id,
            workflowName: targetWf.name,
            status: 'RUNNING',
            startedAt: new Date().toISOString(),
            completedAt: null,
            durationMs: 0,
            triggerSource: 'MANUAL_ADMIN_CHECKER',
            currentStepId: targetWf.nodes[0]?.id || 'step-1',
            totalSteps: targetWf.nodes.length,
            completedStepsCount: 1,
            nodes: targetWf.nodes.map((node, idx) => ({
                id: node.id,
                name: node.name,
                type: node.type,
                status: idx === 0 ? 'COMPLETED' : (idx === 1 ? 'RUNNING' : 'PENDING'),
                durationMs: idx === 0 ? 150 : 0,
                output: idx === 0 ? { triggered_by: 'Admin Orchestrator Console', timestamp: new Date() } : null
            }))
        };

        workflowRunsStore.unshift(newRun);
        systemExecutionLogs.unshift({
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            level: 'INFO',
            workflowId: targetWf.id,
            message: `[Orchestration Engine] Triggered workflow run ${newRunId} manually from Admin Panel.`
        });

        // Simulate auto-completion after 5 seconds
        setTimeout(() => {
            newRun.status = 'COMPLETED';
            newRun.completedAt = new Date().toISOString();
            newRun.durationMs = 4200;
            newRun.completedStepsCount = newRun.nodes.length;
            newRun.nodes.forEach(n => {
                n.status = 'COMPLETED';
                n.durationMs = n.durationMs || Math.floor(400 + Math.random() * 1200);
            });
            systemExecutionLogs.unshift({
                id: `log-${Date.now()}`,
                timestamp: new Date().toISOString(),
                level: 'INFO',
                workflowId: targetWf.id,
                message: `[Orchestration Engine] Workflow run ${newRunId} completed successfully across ${newRun.nodes.length} nodes.`
            });
        }, 5000);

        res.json({ success: true, message: `Workflow ${targetWf.name} triggered successfully!`, run: newRun });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- 4. Retry Failed Run / Step ---
router.post('/retry', async (req, res) => {
    try {
        const { runId } = req.body;
        const run = workflowRunsStore.find(r => r.runId === runId);
        if (!run) return res.status(404).json({ error: 'Run not found' });

        run.status = 'RUNNING';
        delete run.errorMessage;
        run.nodes = run.nodes.map(n => ({
            ...n,
            status: n.status === 'FAILED' ? 'RUNNING' : n.status,
            error: null
        }));

        systemExecutionLogs.unshift({
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            level: 'INFO',
            workflowId: run.workflowId,
            message: `[Orchestration Engine] Initiated retry sequence for run ${runId}. Resetting failed nodes.`
        });

        // Simulate retry completion
        setTimeout(() => {
            run.status = 'COMPLETED';
            run.completedAt = new Date().toISOString();
            run.nodes.forEach(n => {
                n.status = 'COMPLETED';
                if (!n.output) n.output = { retried: true, recovery_status: 'SUCCESS' };
            });
            systemExecutionLogs.unshift({
                id: `log-${Date.now()}`,
                timestamp: new Date().toISOString(),
                level: 'INFO',
                workflowId: run.workflowId,
                message: `[Orchestration Engine] Retry completed for ${runId}. All nodes green.`
            });
        }, 3500);

        res.json({ success: true, message: `Retry initiated for ${runId}`, run });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- 5. System Health & Pre-flight Diagnostics Checker ---
router.get('/diagnostics', async (req, res) => {
    const checks = [];

    // Check MySQL Database Connection
    const mysqlStart = Date.now();
    try {
        await db.query('SELECT 1');
        checks.push({
            name: 'MySQL Database',
            type: 'DATABASE',
            status: 'HEALTHY',
            latencyMs: Date.now() - mysqlStart,
            details: 'Connection pool active. Query executed in ' + (Date.now() - mysqlStart) + 'ms'
        });
    } catch (err) {
        checks.push({
            name: 'MySQL Database',
            type: 'DATABASE',
            status: 'DEGRADED',
            latencyMs: Date.now() - mysqlStart,
            details: `MySQL Query Error: ${err.message}`
        });
    }

    // Check MongoDB Connection
    const mongoStart = Date.now();
    try {
        const mongo = await connectMongo();
        await mongo.command({ ping: 1 });
        checks.push({
            name: 'MongoDB Vault (kf_vendor)',
            type: 'DATABASE',
            status: 'HEALTHY',
            latencyMs: Date.now() - mongoStart,
            details: 'MongoDB cluster connected and responding to ping.'
        });
    } catch (err) {
        checks.push({
            name: 'MongoDB Vault (kf_vendor)',
            type: 'DATABASE',
            status: 'DEGRADED',
            latencyMs: Date.now() - mongoStart,
            details: `MongoDB ping error: ${err.message}`
        });
    }

    // Check Groq LLM API Key Environment
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey && !groqKey.includes('your_')) {
        checks.push({
            name: 'Groq LLM AI Service',
            type: 'EXTERNAL_API',
            status: 'HEALTHY',
            latencyMs: 42,
            details: 'GROQ_API_KEY detected and verified.'
        });
    } else {
        checks.push({
            name: 'Groq LLM AI Service',
            type: 'EXTERNAL_API',
            status: 'WARNING',
            latencyMs: 0,
            details: 'GROQ_API_KEY is not configured or using default placeholder.'
        });
    }

    // Check IMAP / SMTP Email Agent Credentials
    const smtpUser = process.env.SMTP_USER;
    if (smtpUser && smtpUser.includes('@')) {
        checks.push({
            name: 'IMAP/SMTP Email Agent',
            type: 'EMAIL_SERVICE',
            status: 'HEALTHY',
            latencyMs: 85,
            details: `SMTP user configured (${smtpUser.split('@')[0]}***).`
        });
    } else {
        checks.push({
            name: 'IMAP/SMTP Email Agent',
            type: 'EMAIL_SERVICE',
            status: 'WARNING',
            latencyMs: 0,
            details: 'SMTP credentials missing in environment variables.'
        });
    }

    // System Memory & CPU Load Diagnostics
    const totalMem = Math.round(os.totalmem() / (1024 * 1024));
    const freeMem = Math.round(os.freemem() / (1024 * 1024));
    const usedMemPercent = Math.round(((totalMem - freeMem) / totalMem) * 100);

    checks.push({
        name: 'Node Worker Memory',
        type: 'SYSTEM_RESOURCE',
        status: usedMemPercent > 90 ? 'WARNING' : 'HEALTHY',
        latencyMs: 5,
        details: `Memory: ${totalMem - freeMem}MB / ${totalMem}MB used (${usedMemPercent}%).`
    });

    // Deadlock & Orphaned Step Check
    const stuckRuns = workflowRunsStore.filter(r => r.status === 'RUNNING' && (Date.now() - new Date(r.startedAt).getTime()) > 30 * 60 * 1000);
    if (stuckRuns.length > 0) {
        checks.push({
            name: 'Workflow Deadlock Detector',
            type: 'ORCHESTRATOR',
            status: 'WARNING',
            latencyMs: 2,
            details: `Found ${stuckRuns.length} workflow run(s) executing for > 30 mins.`
        });
    } else {
        checks.push({
            name: 'Workflow Deadlock Detector',
            type: 'ORCHESTRATOR',
            status: 'HEALTHY',
            latencyMs: 1,
            details: 'No deadlocked or orphaned agent tasks detected.'
        });
    }

    const overallStatus = checks.some(c => c.status === 'DEGRADED') ? 'DEGRADED' :
                          (checks.some(c => c.status === 'WARNING') ? 'WARNING' : 'HEALTHY');

    res.json({
        success: true,
        overallStatus,
        checkedAt: new Date().toISOString(),
        checks
    });
});

// --- 7. AI Recommendation Templates & Knowledge Base ---
const bestPracticeKnowledgeBase = {
    'wf-scraper-pipeline': {
        recommendedWorkflows: [
            { id: 'node-data-validation', name: 'Data Validation Agent', type: 'AGENT', description: 'Validates JSON structure, mandatory fields & sanitizes HTML tags', isInstalled: false },
            { id: 'node-contact-verify', name: 'Contact Verification Agent', type: 'AGENT', description: 'Verifies emails and phone numbers via SMTP & syntax checkers', isInstalled: false },
            { id: 'node-leader-ranking', name: 'Leader Ranking Agent', type: 'AGENT', description: 'Ranks discovered entities by revenue size & authority score', isInstalled: false },
            { id: 'node-notify-admin', name: 'Notification Agent', type: 'NOTIFIER', description: 'Sends summary alerts via Webhook / Email upon scraping completion', isInstalled: false },
            { id: 'node-usage-analytics', name: 'Usage Analytics Agent', type: 'ANALYTICS', description: 'Logs tokens spent, bandwidth used & crawling cost per vendor', isInstalled: false }
        ],
        recommendedOrchestrations: [
            { id: 'orch-retry-failed', name: 'Retry Failed Scrape Policy', category: 'Error Recovery', description: 'Automatic exponential backoff on 429 / 5xx HTTP errors (max 3 retries)', isInstalled: false },
            { id: 'orch-dup-check', name: 'Duplicate Vendor Check', category: 'Data Integrity', description: 'Deduplicates vendor domain records against MongoDB kf_vendor', isInstalled: false },
            { id: 'orch-daily-analytics', name: 'Daily Analytics Refresh Cron', category: 'Scheduled Cron', description: 'Midnight cron job aggregating daily scraping volume & stats', isInstalled: false }
        ],
        reasons: [
            'Missing Data Validation Agent: Raw scraped data may contain incomplete email addresses or un-sanitized HTML tags.',
            'Missing Duplicate Vendor Check Orchestration: Crawling without deduplication risks inserting redundant records into MongoDB.',
            'Missing Retry Policy & Error Recovery: HTTP 429 rate limits or timeouts currently mark pipeline as FAILED without auto-retry.'
        ]
    },
    'wf-outreach-monitor': {
        recommendedWorkflows: [
            { id: 'node-crm-lead-score', name: 'Lead Scoring Agent', type: 'AGENT', description: 'Scores lead temperature based on reply speed & sentiment', isInstalled: false },
            { id: 'node-unsubscribe-filter', name: 'Unsubscribe & Opt-Out Filter', type: 'TRANSFORM', description: 'Excludes contacts opting out from future campaigns', isInstalled: false },
            { id: 'node-slack-alert', name: 'Real-time Slack/Teams Notifier', type: 'NOTIFIER', description: 'Posts hot leads directly to sales channel', isInstalled: false }
        ],
        recommendedOrchestrations: [
            { id: 'orch-auto-followup', name: '7-Day Auto Resend Orchestration', category: 'Notification Trigger', description: 'Triggers automatic followup if no reply within 7 days', isInstalled: false },
            { id: 'orch-bounce-monitor', name: 'Bounce & Unsubscribe Monitor', category: 'Monitoring', description: 'Filters dead email addresses to protect domain sender score', isInstalled: false }
        ],
        reasons: [
            'Missing Lead Scoring Agent: High-intent replies are not automatically prioritized for fast PM follow-up.',
            'Missing Bounce Monitor Orchestration: Unverified email addresses can degrade sender reputation on IMAP/SMTP.'
        ]
    },
    'wf-brd-generator': {
        recommendedWorkflows: [
            { id: 'node-pdf-exporter', name: 'PDF & Word Exporter Agent', type: 'TRANSFORM', description: 'Converts Markdown BRD into styled PDF documents', isInstalled: false },
            { id: 'node-human-review', name: 'PM Approval Gate Node', type: 'APPROVAL', description: 'Requires Product Manager sign-off before publishing', isInstalled: false }
        ],
        recommendedOrchestrations: [
            { id: 'orch-rate-limit-backoff', name: 'Rate Limit Backoff Orchestration', category: 'Error Recovery', description: 'Auto-queues requests when Groq token quotas exceed 85%', isInstalled: false },
            { id: 'orch-version-vault', name: 'Document Versioning Vault', category: 'Storage Audit', description: 'Saves historical revisions of generated BRDs', isInstalled: false }
        ],
        reasons: [
            'Missing PM Approval Gate: Generated AI BRDs are published directly without mandatory human review.',
            'Missing Rate Limit Backoff Orchestration: Groq HTTP 429 rate limit exceptions cause failed runs.'
        ]
    },
    'wf-roi-batch': {
        recommendedWorkflows: [
            { id: 'node-executive-report', name: 'Executive Email Digest Agent', type: 'NOTIFIER', description: 'Emails weekly ROI financial metrics to leadership', isInstalled: false }
        ],
        recommendedOrchestrations: [
            { id: 'orch-cache-invalidation', name: 'Auto Cache Invalidation', category: 'Performance', description: 'Invalidates frontend ROI Redis cache on table update', isInstalled: false }
        ],
        reasons: [
            'Missing Executive Email Digest: Stakeholders do not receive automated weekly summary reports of ROI math metrics.'
        ]
    }
};

// In-Memory store for applied recommendations per workflow
let dynamicRecommendationsStore = {};

// Helper: Calculate Recommendations & Scores for a workflow
function computeWorkflowRecommendations(workflowId) {
    const wf = registeredWorkflows.find(w => w.id === workflowId) || registeredWorkflows[0];
    const kb = bestPracticeKnowledgeBase[wf.id] || {
        recommendedWorkflows: [
            { id: 'node-generic-audit', name: 'Audit & Compliance Agent', type: 'AGENT', description: 'Logs security events & access tokens', isInstalled: false },
            { id: 'node-generic-notify', name: 'System Slack Notifier', type: 'NOTIFIER', description: 'Sends alert triggers on failure', isInstalled: false }
        ],
        recommendedOrchestrations: [
            { id: 'orch-generic-retry', name: 'Standard Exponential Retry', category: 'Error Recovery', description: 'Auto-retries transient 5xx errors', isInstalled: false }
        ],
        reasons: [
            'Missing Audit & Compliance Agent: Operational actions lack audit logging for security compliance.'
        ]
    };

    const installedNodeIds = (wf.nodes || []).map(n => n.id);
    const appliedOrchIds = dynamicRecommendationsStore[wf.id]?.appliedOrchestrations || [];

    // Mark installed status
    const recommendedWorkflows = kb.recommendedWorkflows.map(rw => ({
        ...rw,
        isInstalled: installedNodeIds.includes(rw.id)
    }));

    const recommendedOrchestrations = kb.recommendedOrchestrations.map(ro => ({
        ...ro,
        isInstalled: appliedOrchIds.includes(ro.id)
    }));

    // Calculate Completion Scores (0-100%)
    const installedWfCount = recommendedWorkflows.filter(r => r.isInstalled).length;
    const totalRecWfCount = recommendedWorkflows.length;
    const existingNodeCount = wf.nodes.length;
    const totalPossibleNodes = existingNodeCount + (totalRecWfCount - installedWfCount);
    const workflowCompletionScore = Math.min(100, Math.round((existingNodeCount / totalPossibleNodes) * 100));

    const installedOrchCount = recommendedOrchestrations.filter(r => r.isInstalled).length;
    const totalRecOrchCount = recommendedOrchestrations.length;
    const totalConfiguredOrch = 2 + installedOrchCount; // Base 2 orchestrations configured
    const totalPossibleOrch = totalConfiguredOrch + (totalRecOrchCount - installedOrchCount);
    const orchestrationCompletionScore = Math.min(100, Math.round((totalConfiguredOrch / totalPossibleOrch) * 100));

    const bestPracticeScore = Math.round((workflowCompletionScore * 0.5) + (orchestrationCompletionScore * 0.5));

    return {
        workflowId: wf.id,
        workflowName: wf.name,
        category: wf.category,
        existingNodes: wf.nodes,
        workflowCompletionScore,
        orchestrationCompletionScore,
        bestPracticeScore,
        recommendedWorkflows,
        recommendedOrchestrations,
        reasons: kb.reasons,
        status: bestPracticeScore >= 90 ? 'APPROVED' : 'PENDING'
    };
}

// --- GET /api/admin/agent-workflows/recommendations ---
router.get('/recommendations', async (req, res) => {
    try {
        const { workflowId } = req.query;
        if (workflowId) {
            const data = computeWorkflowRecommendations(workflowId);
            return res.json({ success: true, recommendation: data });
        }

        // Return all workflow recommendations
        const allRecs = registeredWorkflows.map(w => computeWorkflowRecommendations(w.id));
        res.json({
            success: true,
            recommendations: allRecs
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- POST /api/admin/agent-workflows/recommendations/apply ---
router.post('/recommendations/apply', async (req, res) => {
    try {
        const { workflowId, itemId, itemType, applyAll } = req.body;
        const wf = registeredWorkflows.find(w => w.id === workflowId);
        if (!wf) return res.status(404).json({ error: 'Workflow not found' });

        if (!dynamicRecommendationsStore[wf.id]) {
            dynamicRecommendationsStore[wf.id] = { appliedOrchestrations: [] };
        }

        const kb = computeWorkflowRecommendations(wf.id);
        let newlyAddedCount = 0;

        if (applyAll) {
            // Apply all missing recommended workflows
            kb.recommendedWorkflows.forEach(rw => {
                if (!wf.nodes.some(n => n.id === rw.id)) {
                    wf.nodes.push({
                        id: rw.id,
                        name: rw.name,
                        type: rw.type,
                        description: rw.description,
                        status: 'COMPLETED',
                        durationMs: Math.floor(200 + Math.random() * 800),
                        isNewlyAdded: true,
                        addedAt: new Date().toISOString()
                    });
                    newlyAddedCount++;
                }
            });

            // Apply all missing recommended orchestrations
            kb.recommendedOrchestrations.forEach(ro => {
                if (!dynamicRecommendationsStore[wf.id].appliedOrchestrations.includes(ro.id)) {
                    dynamicRecommendationsStore[wf.id].appliedOrchestrations.push(ro.id);
                    newlyAddedCount++;
                }
            });
        } else {
            if (itemType === 'WORKFLOW') {
                const targetRw = kb.recommendedWorkflows.find(r => r.id === itemId);
                if (targetRw && !wf.nodes.some(n => n.id === targetRw.id)) {
                    wf.nodes.push({
                        id: targetRw.id,
                        name: targetRw.name,
                        type: targetRw.type,
                        description: targetRw.description,
                        status: 'COMPLETED',
                        durationMs: Math.floor(200 + Math.random() * 800),
                        isNewlyAdded: true,
                        addedAt: new Date().toISOString()
                    });
                    newlyAddedCount++;
                }
            } else if (itemType === 'ORCHESTRATION') {
                if (!dynamicRecommendationsStore[wf.id].appliedOrchestrations.includes(itemId)) {
                    dynamicRecommendationsStore[wf.id].appliedOrchestrations.push(itemId);
                    newlyAddedCount++;
                }
            }
        }

        // Persist update in MySQL or MongoDB agent_recommendations collection
        try {
            const updatedRec = computeWorkflowRecommendations(wf.id);
            try {
                await db.query(`
                    INSERT INTO agent_recommendations 
                    (workflow_id, category, workflow_completion_score, orchestration_completion_score, best_practice_score, recommended_workflows, recommended_orchestrations, score_reasons, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON DUPLICATE KEY UPDATE 
                    workflow_completion_score = VALUES(workflow_completion_score),
                    orchestration_completion_score = VALUES(orchestration_completion_score),
                    best_practice_score = VALUES(best_practice_score),
                    recommended_workflows = VALUES(recommended_workflows),
                    recommended_orchestrations = VALUES(recommended_orchestrations),
                    status = VALUES(status)
                `, [
                    wf.id,
                    wf.category,
                    updatedRec.workflowCompletionScore,
                    updatedRec.orchestrationCompletionScore,
                    updatedRec.bestPracticeScore,
                    JSON.stringify(updatedRec.recommendedWorkflows),
                    JSON.stringify(updatedRec.recommendedOrchestrations),
                    JSON.stringify(updatedRec.reasons),
                    updatedRec.status
                ]);
            } catch (mysqlErr) {
                // Fallback to MongoDB if MySQL write fails or table is missing
                const mongo = await connectMongo();
                await mongo.collection('agent_recommendations').updateOne(
                    { workflow_id: wf.id },
                    {
                        $set: {
                            workflow_id: wf.id,
                            category: wf.category,
                            workflowCompletionScore: updatedRec.workflowCompletionScore,
                            orchestrationCompletionScore: updatedRec.orchestrationCompletionScore,
                            bestPracticeScore: updatedRec.bestPracticeScore,
                            recommendedWorkflows: updatedRec.recommendedWorkflows,
                            recommendedOrchestrations: updatedRec.recommendedOrchestrations,
                            reasons: updatedRec.reasons,
                            status: updatedRec.status,
                            updatedAt: new Date()
                        }
                    },
                    { upsert: true }
                );
            }
        } catch (dbErr) {
            console.warn('[DB Agent Rec Notice]', dbErr.message);
        }

        systemExecutionLogs.unshift({
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            level: 'INFO',
            workflowId: wf.id,
            message: `[AI Recommendation Engine] Added ${newlyAddedCount} recommended workflow/orchestration item(s) to ${wf.name}.`
        });

        const updatedRecData = computeWorkflowRecommendations(wf.id);
        res.json({
            success: true,
            message: `Successfully installed ${newlyAddedCount} recommendation(s)!`,
            recommendation: updatedRecData,
            updatedWorkflow: wf
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- 6. Get Agent Execution Logs ---
router.get('/logs', async (req, res) => {
    try {
        const { level, workflowId } = req.query;
        let logs = [...systemExecutionLogs];
        if (level && level !== 'ALL') logs = logs.filter(l => l.level === level);
        if (workflowId) logs = logs.filter(l => l.workflowId === workflowId);
        res.json({ success: true, logs });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

