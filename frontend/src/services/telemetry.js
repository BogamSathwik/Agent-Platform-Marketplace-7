import API_BASE_URL from '../config/api';

// Generate or retrieve unique session ID
export const getSessionId = () => {
    try {
        let sid = sessionStorage.getItem('agentvise_session_id');
        if (!sid) {
            sid = 'sess_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
            sessionStorage.setItem('agentvise_session_id', sid);
        }
        return sid;
    } catch (e) {
        return 'sess_fallback_' + Date.now();
    }
};

// Send heartbeat to backend
export const sendHeartbeat = async (agentIdOrOptions = null, pageArg = window.location.pathname) => {
    try {
        let agentId = null;
        let page = pageArg;

        if (typeof agentIdOrOptions === 'object' && agentIdOrOptions !== null) {
            agentId = agentIdOrOptions.agentId || null;
            page = agentIdOrOptions.page || window.location.pathname;
        } else {
            agentId = agentIdOrOptions;
        }

        const sessionId = getSessionId();
        let userId = null;
        try {
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const u = JSON.parse(userStr);
                userId = u.id || u.ID || u.userId || null;
            }
        } catch (e) { }

        await fetch(`${API_BASE_URL}/api/realtime/heartbeat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sessionId,
                agentId: agentId ? Number(agentId) : null,
                page,
                userId
            })
        });
    } catch (e) {
        // Silently catch network errors
    }
};

// Fetch platform-wide real-time stats
export const fetchPlatformStats = async () => {
    try {
        const res = await fetch(`${API_BASE_URL}/api/realtime/stats`);
        if (!res.ok) throw new Error('Failed to fetch platform stats');
        return await res.json();
    } catch (e) {
        console.warn('Error fetching platform stats:', e.message);
        return null;
    }
};

// Fetch individual agent or application reputation & telemetry
export const fetchAgentReputation = async (targetId, targetType = 'AGENT') => {
    if (!targetId) return null;
    try {
        const endpoint = targetType === 'APP' 
            ? `${API_BASE_URL}/api/applications/${targetId}/reputation` 
            : `${API_BASE_URL}/api/agents/${targetId}/reputation`;
        const res = await fetch(endpoint);
        if (!res.ok) throw new Error('Failed to fetch reputation');
        return await res.json();
    } catch (e) {
        console.warn(`Error fetching reputation for ${targetType} ${targetId}:`, e.message);
        return null;
    }
};
