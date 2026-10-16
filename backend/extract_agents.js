const fs = require('fs');
const readline = require('readline');

async function extract() {
    const fileStream = fs.createReadStream('C:/Users/SATHWIK BOGAM/.gemini/antigravity-ide/brain/762979e5-1e53-4c04-8581-ce4567d21b9d/.system_generated/logs/transcript_full.jsonl');
    const rl = readline.createInterface({ input: fileStream });

    for await (const line of rl) {
        if (line.includes('Total Agents in DB: 124')) {
            const data = JSON.parse(line);
            fs.writeFileSync('backend/extracted_output.txt', data.content);
            console.log('Extracted step content!');
            break;
        }
    }
}
extract();
