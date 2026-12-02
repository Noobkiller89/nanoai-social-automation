import { Preset, Template, Profile } from '../types';

export const PRESETS: Preset[] = [
    { name: 'IG Post', label: '1:1', width: 1080, height: 1080, platform: 'instagram', icon: '□' },
    { name: 'IG Story', label: '9:16', width: 1080, height: 1920, platform: 'instagram', icon: '▯' },
    { name: 'IG Portrait', label: '4:5', width: 1080, height: 1350, platform: 'instagram', icon: '▮' },
    { name: 'FB Post', label: '1.91:1', width: 1200, height: 630, platform: 'facebook', icon: '▭' },
    { name: 'YT Thumb', label: '16:9', width: 1920, height: 1080, platform: 'youtube', icon: '▬' },
    { name: 'TikTok', label: '9:16', width: 1080, height: 1920, platform: 'tiktok', icon: '▯' },
    { name: 'Pinterest', label: '2:3', width: 1000, height: 1500, platform: 'pinterest', icon: '▯' },
    { name: 'Web Banner', label: '21:9', width: 2560, height: 1080, platform: 'web', icon: '▬' },
    { name: 'Custom', label: '?', width: 1080, height: 1080, platform: 'custom', icon: '+' },
];

// Map from pipeline format strings to preset indices
export const FORMAT_TO_PRESET: Record<string, { w: number; h: number }> = {
    '1:1': { w: 1080, h: 1080 },
    '9:16': { w: 1080, h: 1920 },
    '4:5': { w: 1080, h: 1350 },
    '1.91:1': { w: 1200, h: 630 },
    '16:9': { w: 1920, h: 1080 },
    '9:16_tt': { w: 1080, h: 1920 },
    '2:3': { w: 1000, h: 1500 },
    '21:9': { w: 2560, h: 1080 },
    'banner_728': { w: 728, h: 90 },
    'banner_300': { w: 300, h: 250 },
};

export const TEMPLATES: Template[] = [
    {
        name: 'Marketing Sale',
        objects: [
            { type: 'rect', left: 0, top: 0, width: 1080, height: 1080, fill: '#1a1a1a' },
            { type: 'i-text', text: 'SUMMER\nSALE', left: 540, top: 400, fontSize: 120, fill: '#ffffff', fontWeight: 'bold', textAlign: 'center', originX: 'center' },
            { type: 'i-text', text: 'UP TO 50% OFF', left: 540, top: 600, fontSize: 60, fill: '#3b82f6', fontWeight: 'bold', originX: 'center' },
            { type: 'rect', left: 440, top: 750, width: 200, height: 80, fill: '#ffffff', rx: 40, ry: 40 },
            { type: 'i-text', text: 'SHOP NOW', left: 540, top: 790, fontSize: 24, fill: '#000000', fontWeight: 'bold', originX: 'center', originY: 'center' }
        ]
    }
];

export const DEFAULT_PROFILES: Profile[] = [
    { id: 'nanoai', name: 'NanoAI Marketing', colors: ['#6366f1', '#0f172a', '#f8fafc'], logos: [] },
];
