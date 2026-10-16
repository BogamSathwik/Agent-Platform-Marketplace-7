const express = require('express');
const http = require('http');
const orchestrationRoutes = require('./routes/orchestrationRoutes');

const app = express();
app.use(express.json());
app.use('/api/admin/agent-workflows', orchestrationRoutes);

const server = app.listen(11499);

function makeRequest(path, method = 'GET', body = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 11499,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    resolve(data);
                }
            });
        });

        req.on('error', reject);
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

async function runTests() {
    console.log("=== Testing AI Recommendation API Endpoints ===");

    // 1. Fetch Recommendations
    console.log("\n1. GET /api/admin/agent-workflows/recommendations?workflowId=wf-scraper-pipeline");
    const recRes = await makeRequest('/api/admin/agent-workflows/recommendations?workflowId=wf-scraper-pipeline');
    console.log("Response:", JSON.stringify(recRes, null, 2));

    // 2. Apply One Recommendation
    console.log("\n2. POST /api/admin/agent-workflows/recommendations/apply (Single Item)");
    const applyRes = await makeRequest('/api/admin/agent-workflows/recommendations/apply', 'POST', {
        workflowId: 'wf-scraper-pipeline',
        itemId: 'node-data-validation',
        itemType: 'WORKFLOW'
    });
    console.log("Response:", JSON.stringify(applyRes, null, 2));

    // 3. Verify updated scores
    console.log("\n3. GET /api/admin/agent-workflows/recommendations?workflowId=wf-scraper-pipeline (Post Apply)");
    const updatedRecRes = await makeRequest('/api/admin/agent-workflows/recommendations?workflowId=wf-scraper-pipeline');
    console.log("Updated Scores:", {
        workflowCompletionScore: updatedRecRes.recommendation.workflowCompletionScore,
        orchestrationCompletionScore: updatedRecRes.recommendation.orchestrationCompletionScore,
        bestPracticeScore: updatedRecRes.recommendation.bestPracticeScore
    });

    console.log("\n=== Test Complete ===");
    server.close();
}

runTests().catch(err => {
    console.error(err);
    server.close();
});
