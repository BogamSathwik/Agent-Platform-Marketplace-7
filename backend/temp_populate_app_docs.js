const db = require('./db');
require('dotenv').config();

async function fillAppDetails() {
    try {
        const [apps] = await db.query('SELECT ID, APP_NAME, DESCRIPTION FROM APPLICATION_MAIN_LIST');
        const geminiApiKey = process.env.GEMINI_API_KEY;

        if (!geminiApiKey || geminiApiKey.includes('your_')) {
            console.error("Gemini API key is missing.");
            process.exit(1);
        }

        for (const app of apps) {
            console.log(`Generating details for: ${app.APP_NAME}`);

            const prompt = `Act as a Senior Technical Product Manager. For the following software application, generate detailed content for these technical/business columns:
            
            App Name: ${app.APP_NAME}
            Short Description: ${app.DESCRIPTION}

            Please provide content for exactly these 6 fields in a valid JSON object:
            1. BRD_DOC: (Markdown string) Professional Business Requirement Document outlining objectives, scope, and key stakeholders.
            2. TRD_DOC: (Markdown string) Technical Requirement Document describing architecture, tech stack (MERN suggested), and database schema.
            3. USE_CASES: (Markdown string) List 4-5 key business use cases with clear "If/Then" logic.
            4. USER_STORIES: (Markdown string) 4-6 user stories in "As a [role], I want to [action] so that [benefit]" format.
            5. INSTALL_INSTRUCTIONS: (Markdown string) Step-by-step guide for local setup (Node.js, MySQL, NPM).
            6. GITHUB_LINK: (String) A plausible placeholder GitHub URL like https://github.com/i3techno/repo-name

            Return ONLY the raw JSON object. No conversational text.`;

            try {
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${geminiApiKey}`, {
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
                if (!text) continue;

                // Clean JSON string if LLM wrapped it in code blocks
                const jsonMatch = text.match(/\{[\s\S]*\}/);
                if (!jsonMatch) continue;

                const details = JSON.parse(jsonMatch[0]);

                await db.query(`
                    UPDATE APPLICATION_MAIN_LIST 
                    SET BRD_DOC = ?, 
                        TRD_DOC = ?, 
                        USE_CASES = ?, 
                        USER_STORIES = ?, 
                        INSTALL_INSTRUCTIONS = ?, 
                        GITHUB_LINK = ?
                    WHERE ID = ?`,
                    [
                        details.BRD_DOC,
                        details.TRD_DOC,
                        details.USE_CASES,
                        details.USER_STORIES,
                        details.INSTALL_INSTRUCTIONS,
                        details.GITHUB_LINK,
                        app.ID
                    ]
                );
                console.log(`Successfully updated ${app.APP_NAME}`);
                // Add delay to avoid rate limits
                await new Promise(resolve => setTimeout(resolve, 2000));
            } catch (err) {
                console.error(`Error processing ${app.APP_NAME}:`, err.message);
            }
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

fillAppDetails();
