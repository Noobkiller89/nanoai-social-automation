import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
});

export const SovereignAPI = {
    // Mission Control
    initializeMission: async (data: any) => {
        const response = await api.post('/mission/initialize', data);
        return response.data;
    },
    getMissionStatus: async (sessionId: string) => {
        const response = await api.get(`/mission/status/${sessionId}`);
        return response.data;
    },
    generateStrategy: async (sessionId: string) => {
        const response = await api.post(`/mission/generate-strategy/${sessionId}`);
        return response.data;
    },

    // Live Metrics
    getLiveMetrics: async (projectId?: number) => {
        const response = await api.get('/metrics/live', { params: { project_id: projectId } });
        return response.data;
    },

    // Integrations
    saveIntegration: async (platform: string, token: string, projectId?: number) => {
        const response = await api.post('/integrations/save', { platform, token, project_id: projectId });
        return response.data;
    },

    getProjects: async () => {
        const response = await api.get('/projects');
        return response.data;
    },

    getAnalytics: async (projectId?: number) => {
        const response = await api.get('/metrics/analytics', { params: { project_id: projectId } });
        return response.data;
    },

    getTopContent: async (projectId?: number) => {
        const response = await api.get('/content/top', { params: { project_id: projectId } });
        return response.data;
    },

    getContentDetails: async (assetId: string, projectId?: number) => {
        const response = await api.get(`/content/details/${assetId}`, { params: { project_id: projectId } });
        return response.data;
    },

    configureProject: async (data: any) => {
        const response = await api.post('/projects/configure', data);
        return response.data;
    },

    creatorGenerate: async (projectId?: number) => {
        const response = await api.post('/creator/generate', { project_id: projectId });
        return response.data;
    },

    generateCopy: async (data: { industry: string; platform: string; headline: string; use_ai?: boolean; objective?: string; rsa_headlines?: string[]; rsa_descriptions?: string[] }) => {
        const response = await api.post('/copy/generate', data);
        return response.data;
    },

    critiqueCopy: async (data: { copy: string; platform: string }) => {
        const response = await api.post('/copy/critique', data);
        return response.data;
    },

    getClientsSummary: async () => {
        const response = await api.get('/clients/summary');
        return response.data;
    },

    assistantChat: async (data: {
        message: string;
        project_id?: number;
        history?: { role: string; content: string }[];
        kpi_context?: Record<string, any>;
        alerts?: any[];
        main_objective?: string;
    }) => {
        const response = await api.post('/assistant/chat', data);
        return response.data;
    }
};
