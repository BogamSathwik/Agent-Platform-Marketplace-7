const axios = require('axios');

async function testBRDGeneration() {
    try {
        console.log('Testing AI BRD Generation...');
        const response = await axios.post('http://localhost:11450/api/apps/request/generate-brd', {
            categoryName: 'Food and Beverage',
            description: 'AI-powered inventory system that predicts food waste based on historical sales data.'
        });

        console.log('\n--- AI Generated BRD (Markdown) ---\n');
        console.log(response.data.brd);
        console.log('\n--- End of BRD ---\n');

    } catch (error) {
        console.error('Error testing BRD generation:', error.message);
        if (error.response) {
            console.error('Data:', error.response.data);
        }
    }
}

testBRDGeneration();
