const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const CLIENTS_STORE_PATH = path.join(__dirname, '..', 'clients_store.json');

// Default initial clients if store does not exist
const DEFAULT_CLIENTS = [
    {
        id: 1,
        clientId: 'CLI-1001',
        companyName: 'Apex Global Logistics',
        contactEmail: 'contact@apexlogistics.com',
        passwordHash: '$2b$10$wT/pI16h0Y89k.xNn/8D5.sN6uJc20d7Yf5iYhH3w9jX4y0C0A9d2', // client123
        plainPassword: 'client123',
        industry: 'Supply Chain & Logistics',
        requestedAgents: [1, 29],
        createdAt: '2026-02-18T10:00:00.000Z'
    },
    {
        id: 2,
        clientId: 'CLI-1002',
        companyName: 'FinServe Capital Partners',
        contactEmail: 'client@finserve.com',
        passwordHash: '$2b$10$wT/pI16h0Y89k.xNn/8D5.sN6uJc20d7Yf5iYhH3w9jX4y0C0A9d2', // client123
        plainPassword: 'client123',
        industry: 'Finance & Banking',
        requestedAgents: [31],
        createdAt: '2026-03-05T12:30:00.000Z'
    },
    {
        id: 3,
        clientId: 'CLI-1003',
        companyName: 'Starlight Retail Brands',
        contactEmail: 'ops@starlightretail.com',
        passwordHash: '$2b$10$wT/pI16h0Y89k.xNn/8D5.sN6uJc20d7Yf5iYhH3w9jX4y0C0A9d2', // client123
        plainPassword: 'client123',
        industry: 'E-commerce & Retail',
        requestedAgents: [],
        createdAt: '2026-04-12T15:45:00.000Z'
    }
];

const readClientsStore = () => {
    try {
        if (!fs.existsSync(CLIENTS_STORE_PATH)) {
            fs.writeFileSync(CLIENTS_STORE_PATH, JSON.stringify(DEFAULT_CLIENTS, null, 2), 'utf8');
            return DEFAULT_CLIENTS;
        }
        const data = fs.readFileSync(CLIENTS_STORE_PATH, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        console.error('Error reading clients_store.json:', e.message);
        return DEFAULT_CLIENTS;
    }
};

const writeClientsStore = (clients) => {
    try {
        fs.writeFileSync(CLIENTS_STORE_PATH, JSON.stringify(clients, null, 2), 'utf8');
    } catch (e) {
        console.error('Error writing clients_store.json:', e.message);
    }
};

const findClientByIdentifier = (identifier) => {
    if (!identifier) return null;
    const cleanId = String(identifier).trim().toLowerCase();
    const clients = readClientsStore();
    return clients.find(c =>
        c.clientId.toLowerCase() === cleanId ||
        c.contactEmail.toLowerCase() === cleanId
    );
};

const verifyClientPassword = async (client, password) => {
    if (!client || !password) return false;
    if (client.plainPassword && client.plainPassword === password) return true;
    if (client.passwordHash) {
        try {
            return await bcrypt.compare(password, client.passwordHash);
        } catch (e) {
            return false;
        }
    }
    return false;
};

const requestAgentForClient = (clientId, agentId, agentName = '') => {
    const clients = readClientsStore();
    const cleanId = String(clientId).trim().toLowerCase();
    const client = clients.find(c => c.clientId.toLowerCase() === cleanId || c.contactEmail.toLowerCase() === cleanId);
    if (!client) return { success: false, error: 'Client not found' };

    if (!client.requestedAgents) client.requestedAgents = [];
    const aid = Number(agentId);
    if (!client.requestedAgents.includes(aid)) {
        client.requestedAgents.push(aid);
    }

    if (!client.interestLog) client.interestLog = [];
    client.interestLog.push({
        agentId: aid,
        agentName,
        requestedAt: new Date().toISOString()
    });

    writeClientsStore(clients);
    return { success: true, requestedAgents: client.requestedAgents };
};

const getClientProfile = (clientId) => {
    const client = findClientByIdentifier(clientId);
    if (!client) return null;
    return {
        id: client.id,
        clientId: client.clientId,
        companyName: client.companyName,
        contactEmail: client.contactEmail,
        industry: client.industry,
        requestedAgents: client.requestedAgents || [],
        interestLog: client.interestLog || []
    };
};

module.exports = {
    findClientByIdentifier,
    verifyClientPassword,
    requestAgentForClient,
    getClientProfile,
    readClientsStore
};
