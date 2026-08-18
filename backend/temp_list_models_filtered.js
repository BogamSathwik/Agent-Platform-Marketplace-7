require('dotenv').config();

async function listModels() {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${geminiApiKey}`);
        const data = await response.json();
        const models = data.models || [];
        const supported = models.filter(m => m.supportedGenerationMethods.includes('generateContent'));
        console.log("Supported Models for generateContent:");
        supported.forEach(m => console.log(`- ${m.name} (${m.displayName})`));
    } catch (err) {
        console.error(err);
    }
}

listModels();
