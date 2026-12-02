"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
    Canvas, FabricImage, IText, Rect, Circle, Triangle,
    Line, Polyline, PencilBrush, Point
} from 'fabric';
import {
    Download, Undo, Redo, ChevronLeft, Sparkles,
    Save, CheckCircle, Scissors, Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWorkspace } from '@/context/WorkspaceContext';

import VisualToolbar from './VisualToolbar';
import VisualInspector from './VisualInspector';
import VisualLayers from './VisualLayers';
import axios from 'axios';
import VisualAssetLibrary from './VisualAssetLibrary';
import { Layer } from '../types';
import { PRESETS, FORMAT_TO_PRESET } from '../utils/constants';

interface VisualLabEditorProps {
    initialImageUrl?: string;
    format?: string; // e.g. '1:1', '9:16', '16:9', '4:5'
    initialText?: string;
    onClose: () => void;
    onComplete?: (dataUrl: string) => void;
}

export default function VisualLabEditor({ initialImageUrl, format, initialText, onClose, onComplete }: VisualLabEditorProps) {
    const { activeClient, updateClient } = useWorkspace();

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fabricRef = useRef<Canvas | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Guard against loading the initial image twice
    const imageLoadedRef = useRef(false);
    // Ref-copy of isCroppingMode to avoid stale closures in canvas events
    const croppingModeRef = useRef(false);

    const [selectedObject, setSelectedObject] = useState<any>(null);
    const [layers, setLayers] = useState<Layer[]>([]);
    const [isPanningMode, setIsPanningMode] = useState(false);
    const [isDrawingMode, setIsDrawingMode] = useState(false);
    const [isCroppingMode, setIsCroppingMode] = useState(false);
    const [croppingPoints, setCroppingPoints] = useState<Point[]>([]);
    const [showAssetLibrary, setShowAssetLibrary] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [showSafeZones, setShowSafeZones] = useState(false);
    // Apply format from pipeline (e.g. '9:16') to set initial canvas dimensions
    const getInitialSize = () => {
        if (format) {
            const preset = FORMAT_TO_PRESET[format];
            if (preset) return { w: preset.w, h: preset.h };
        }
        return { w: 1080, h: 1080 };
    };
    const [projectSize, setProjectSize] = useState(getInitialSize);
    const [zoom, setZoom] = useState(1);
    const [canvasReady, setCanvasReady] = useState(false);

    useEffect(() => {
        if (!fabricRef.current || !canvasReady) return;
        if (format && FORMAT_TO_PRESET[format]) {
            const preset = FORMAT_TO_PRESET[format];
            if (projectSize.w !== preset.w || projectSize.h !== preset.h) {
                applyCanvasPreset(preset.w, preset.h);
            }
        }
    }, [format, canvasReady, projectSize.w, projectSize.h]);

    const [contextMenu, setContextMenu] = useState<{ x: number; y: number; visible: boolean; obj: any } | null>(null);
    const clipboardRef = useRef<any>(null);

    // Close context menu on any standard click
    useEffect(() => {
        const handleClick = () => setContextMenu(null);
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, []);

    // Keep croppingModeRef in sync
    useEffect(() => { croppingModeRef.current = isCroppingMode; }, [isCroppingMode]);

    // Keep drawing mode in sync with fabric
    useEffect(() => {
        if (!fabricRef.current) return;
        fabricRef.current.isDrawingMode = isDrawingMode;
        if (isDrawingMode) {
            const brush = new PencilBrush(fabricRef.current);
            brush.color = activeClient?.color || '#6366f1';
            brush.width = 4;
            fabricRef.current.freeDrawingBrush = brush;
        }
    }, [isDrawingMode]);

    // Keep panning in sync with fabric
    useEffect(() => {
        if (!fabricRef.current) return;
        fabricRef.current.defaultCursor = isPanningMode ? 'grab' : 'default';
        fabricRef.current.selection = !isPanningMode;
    }, [isPanningMode]);

    // ─── Canvas Initialization ────────────────────────────────────────────
    useEffect(() => {
        if (!canvasRef.current || !containerRef.current) return;

        const canvas = new Canvas(canvasRef.current, {
            width: containerRef.current.clientWidth,
            height: containerRef.current.clientHeight,
            backgroundColor: 'transparent',
            preserveObjectStacking: true,
            fireRightClick: true,
            stopContextMenu: true,
        });
        fabricRef.current = canvas;

        // Initialize with container size
        canvas.setDimensions({ 
            width: containerRef.current.clientWidth, 
            height: containerRef.current.clientHeight 
        });

        const syncSelection = (obj: any) => {
            setSelectedObject(obj ? { ...obj.toObject(['id', 'name']), type: obj.type, _ref: obj } : null);
        };

        canvas.on('selection:created', (e) => syncSelection(e.selected?.[0] ?? null));
        canvas.on('selection:updated', (e) => syncSelection(e.selected?.[0] ?? null));
        canvas.on('selection:cleared', () => syncSelection(null));

        const syncLayers = () => {
            const objects = [...canvas.getObjects()].reverse();
            const layerData: Layer[] = objects.map((obj: any) => ({
                id: obj.id || (obj.id = `layer_${Math.random().toString(36).substr(2, 9)}`),
                name: obj.name || (obj.type === 'i-text' ? (obj as any).text?.slice(0, 16) : obj.type),
                type: obj.type,
                visible: obj.visible !== false,
                locked: !!obj.lockMovementX,
                thumbnail: obj.toDataURL({ width: 60, height: 60, multiplier: 1 })
            }));
            setLayers(layerData);
        };

        const saveHistorySnap = () => {
            const json = JSON.stringify(canvas.toObject(['id', 'name']));
            setHistory(prev => {
                const sliced = prev.slice(0, historyRef.current + 1);
                const next = [...sliced, json];
                historyRef.current = next.length - 1;
                setHistoryIndex(historyRef.current);
                return next;
            });
        };

        canvas.on('object:added', () => { syncLayers(); saveHistorySnap(); });
        canvas.on('object:removed', () => { syncLayers(); saveHistorySnap(); });
        canvas.on('object:modified', () => { syncLayers(); saveHistorySnap(); });

        canvas.on('after:render', () => {
            const vpt = canvas.viewportTransform;
            const bg = document.getElementById('virtual-work-area');
            if (vpt && bg) {
                bg.style.transform = `matrix(${vpt[0]}, ${vpt[1]}, ${vpt[2]}, ${vpt[3]}, ${vpt[4]}, ${vpt[5]})`;
            }
        });

        // Panning and context menu
        let isMouseDown = false;
        let lastPan = { x: 0, y: 0 };
        canvas.on('mouse:down', (opt: any) => {
            const e = opt.e as MouseEvent;
            
            // Context Menu
            if (e.button === 2) {
                e.preventDefault();
                const target = canvas.findTarget(e);
                if (target) {
                    canvas.setActiveObject(target as any);
                    canvas.renderAll();
                    setContextMenu({ x: e.clientX, y: e.clientY, visible: true, obj: target });
                } else {
                    setContextMenu({ x: e.clientX, y: e.clientY, visible: true, obj: null });
                }
                return;
            }

            isMouseDown = true;
            lastPan = { x: e.clientX, y: e.clientY };

            if (croppingModeRef.current) {
                const pointer = canvas.getScenePoint(opt.e);
                setCroppingPoints(prev => [...prev, pointer]);
                const marker = new Circle({
                    left: pointer.x, top: pointer.y, radius: 6,
                    fill: '#6366f1', stroke: '#fff', strokeWidth: 2,
                    originX: 'center', originY: 'center',
                    selectable: false, evented: false, name: 'crop_marker'
                });
                canvas.add(marker);
                canvas.renderAll();
            }
        });
        canvas.on('mouse:move', (opt) => {
            if (!isMouseDown || !isPanningModeRef.current) return;
            const e = opt.e as MouseEvent;
            const dx = e.clientX - lastPan.x;
            const dy = e.clientY - lastPan.y;
            const vpt = canvas.viewportTransform;
            if (vpt) {
                vpt[4] += dx;
                vpt[5] += dy;
                canvas.requestRenderAll();
            }
            lastPan = { x: e.clientX, y: e.clientY };
        });
        canvas.on('mouse:up', () => { isMouseDown = false; });

        // Wheel zoom and pan
        canvas.on('mouse:wheel', (opt) => {
            const e = opt.e as WheelEvent;
            
            // If Ctrl/Cmd is held, act as zoom
            if (e.ctrlKey || e.metaKey) {
                const delta = e.deltaY;
                let z = canvas.getZoom();
                z = Math.min(Math.max(z * (delta > 0 ? 0.9 : 1.1), 0.1), 5);
                canvas.zoomToPoint(new Point(e.offsetX, e.offsetY), z);
                setZoom(Math.round(z * 100));
            } else {
                // Otherwise, pan the canvas intuitively using scroll wheel
                const vpt = canvas.viewportTransform;
                if (vpt) {
                    // deltaX is available for trackpads/horizontal scroll wheels
                    vpt[4] -= e.deltaX;
                    vpt[5] -= e.deltaY;
                    canvas.requestRenderAll();
                }
            }
            
            e.preventDefault();
            e.stopPropagation();
        });

        // Signal that canvas is ready
        setCanvasReady(true);

        // Initial fit
        setTimeout(() => fitToScreen(canvas), 100);

        // Window resize listener
        const handleResize = () => fitToScreen(canvas);
        window.addEventListener('resize', handleResize);

        return () => {
            canvas.dispose();
            fabricRef.current = null;
            setCanvasReady(false);
            window.removeEventListener('resize', handleResize);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ─── Load initial image when canvas becomes ready ────────────────────────
    const historyRef = useRef(-1);
    const isPanningModeRef = useRef(false);
    useEffect(() => { isPanningModeRef.current = isPanningMode; }, [isPanningMode]);

    // fitToScreen
    const fitToScreen = useCallback((canvas?: Canvas) => {
        const c = canvas || fabricRef.current;
        if (!c || !containerRef.current) return;
        const container = containerRef.current;
        
        const padding = 120;
        const scale = Math.min(
            (container.clientWidth - padding) / projectSize.w,
            (container.clientHeight - (padding + 100)) / projectSize.h,
            1
        );
        
        c.setZoom(scale);
        
        // Center the project area within the full-screen canvas
        const vpt = c.viewportTransform;
        if (vpt) {
            vpt[4] = (container.clientWidth - projectSize.w * scale) / 2;
            vpt[5] = (container.clientHeight - projectSize.h * scale) / 2;
        }
        
        setZoom(Math.round(scale * 100));
        c.requestRenderAll();
    }, [projectSize]);

    // addImageToCanvas — declared before the useEffect that calls it
    const addImageToCanvas = useCallback(async (canvas: Canvas, url: string, fillBackground = false) => {
        try {
            console.log('Adding image to canvas:', url, 'fill:', fillBackground);
            const isDataUrl = url.startsWith('data:');
            const img = await FabricImage.fromURL(url, isDataUrl ? {} : { crossOrigin: 'anonymous' });

            if (fillBackground) {
                const scale = Math.max(projectSize.w / img.width!, projectSize.h / img.height!);

                img.set({
                    scaleX: scale,
                    scaleY: scale,
                    originX: 'center',
                    originY: 'center',
                    left: projectSize.w / 2,
                    top: projectSize.h / 2,
                    selectable: true,
                    evented: true,
                    name: 'Background'
                });
                img.setCoords();
                canvas.add(img);
                canvas.moveObjectTo(img, 0);
            } else {
                const scale = Math.min(
                    (projectSize.w * 0.85) / img.width!,
                    (projectSize.h * 0.85) / img.height!
                );
                img.set({
                    scaleX: scale,
                    scaleY: scale,
                    originX: 'center',
                    originY: 'center',
                    left: projectSize.w / 2,
                    top: projectSize.h / 2,
                    selectable: true,
                    evented: true,
                    name: 'Imagen'
                });
                img.setCoords();
            }
            if (!fillBackground) {
                canvas.add(img);
            }
            canvas.setActiveObject(img);
            canvas.renderAll();
            
            // Critical: wait for one tick to ensure canvas size is correct before fitting
            setTimeout(() => fitToScreen(canvas), 10);

            // Explicitly call fitToScreen to ensure zoom is correct for the user's viewport
            setTimeout(() => fitToScreen(canvas), 50);
        } catch (err) {
            console.error('Error loading image', err);
        }
    }, [fitToScreen]);

    // Load initial image once canvas is ready
    useEffect(() => {
        if (!canvasReady || !fabricRef.current || imageLoadedRef.current) return;
        if (!initialImageUrl) return;

        // Wait a bit to ensure canvas dimensions are fully applied in the DOM
        const timer = setTimeout(() => {
            if (fabricRef.current && !imageLoadedRef.current) {
                imageLoadedRef.current = true;
                addImageToCanvas(fabricRef.current, initialImageUrl, true).then(() => {
                    setTimeout(() => fitToScreen(fabricRef.current!), 100);
                });
            }
        }, 150);

        return () => clearTimeout(timer);
    }, [canvasReady, initialImageUrl, addImageToCanvas, initialText, activeClient]);

    const addImage = useCallback(async (url: string) => {
        if (!fabricRef.current) return;
        await addImageToCanvas(fabricRef.current, url);
    }, [addImageToCanvas]);

    const addText = () => {
        if (!fabricRef.current) return;
        const width = projectSize.w * 0.7;
        const text = new IText('TEXTO DE IMPACTO', {
            left: projectSize.w / 2,
            top: projectSize.h / 2,
            width: width,
            fontFamily: 'Bebas Neue',
            fill: '#ffffff',
            fontSize: 120, fontWeight: '900',
            textAlign: 'center',
            originX: 'center', originY: 'center',
            charSpacing: 50,
            paintFirst: 'stroke',
            stroke: '#000000',
            strokeWidth: 2,
            name: 'Caja de Texto'
        } as any);
        fabricRef.current.add(text);
        fabricRef.current.setActiveObject(text);
        fabricRef.current.renderAll();
    };

    const addRect = () => {
        if (!fabricRef.current) return;
        const rect = new Rect({
            left: 200, top: 300, fill: activeClient?.color || '#6366f1',
            width: 400, height: 200, rx: 16, ry: 16,
            name: 'Rectángulo'
        } as any);
        fabricRef.current.add(rect);
        fabricRef.current.setActiveObject(rect);
        fabricRef.current.renderAll();
    };

    const addCircle = () => {
        if (!fabricRef.current) return;
        const c = new Circle({
            left: 300, top: 300, radius: 150,
            fill: activeClient?.color || '#6366f1',
            name: 'Círculo'
        } as any);
        fabricRef.current.add(c);
        fabricRef.current.setActiveObject(c);
        fabricRef.current.renderAll();
    };

    const addTriangle = () => {
        if (!fabricRef.current) return;
        const t = new Triangle({
            left: 300, top: 300, width: 300, height: 260,
            fill: activeClient?.color || '#6366f1',
            name: 'Triángulo'
        } as any);
        fabricRef.current.add(t);
        fabricRef.current.setActiveObject(t);
        fabricRef.current.renderAll();
    };

    const addLine = () => {
        if (!fabricRef.current) return;
        const l = new Line([100, 500, 980, 500], {
            stroke: activeClient?.color || '#6366f1',
            strokeWidth: 6, name: 'Línea'
        } as any);
        fabricRef.current.add(l);
        fabricRef.current.setActiveObject(l);
        fabricRef.current.renderAll();
    };

    const addStar = () => {
        if (!fabricRef.current) return;
        // Create a star using polygon points
        const numPoints = 5;
        const outerRadius = 150;
        const innerRadius = 60;
        const points: Point[] = [];
        for (let i = 0; i < numPoints * 2; i++) {
            const r = i % 2 === 0 ? outerRadius : innerRadius;
            const angle = (i * Math.PI) / numPoints - Math.PI / 2;
            points.push(new Point(Math.cos(angle) * r, Math.sin(angle) * r));
        }
        const star = new Polyline(points, {
            fill: activeClient?.color || '#f59e0b',
            stroke: 'transparent', strokeWidth: 0,
            left: 400, top: 400, name: 'Estrella'
        } as any);
        fabricRef.current.add(star);
        fabricRef.current.setActiveObject(star);
        fabricRef.current.renderAll();
    };

    const addPolygon = () => {
        if (!fabricRef.current) return;
        const sides = 6;
        const radius = 150;
        const points: Point[] = [];
        for (let i = 0; i < sides; i++) {
            const angle = (2 * Math.PI * i) / sides - Math.PI / 2;
            points.push(new Point(Math.cos(angle) * radius, Math.sin(angle) * radius));
        }
        const hex = new Polyline(points, {
            fill: activeClient?.color || '#8b5cf6',
            left: 400, top: 400, name: 'Polígono'
        } as any);
        fabricRef.current.add(hex);
        fabricRef.current.setActiveObject(hex);
        fabricRef.current.renderAll();
    };

    const updateProperty = (prop: string, value: any) => {
        if (!fabricRef.current) return;
        const active = fabricRef.current.getActiveObject();
        if (active) {
            active.set(prop as any, value);
            fabricRef.current.renderAll();
            setSelectedObject({ ...active.toObject(['id', 'name']), type: active.type, _ref: active });
        }
    };

    const deleteActive = useCallback(() => {
        if (!fabricRef.current) return;
        const active = fabricRef.current.getActiveObject();
        if (active) {
            fabricRef.current.remove(active);
            fabricRef.current.discardActiveObject();
            fabricRef.current.renderAll();
        }
    }, []);

    const copyActive = useCallback(() => {
        if (!fabricRef.current) return;
        const active = fabricRef.current.getActiveObject();
        if (active) {
            active.clone().then((cloned) => {
                clipboardRef.current = cloned;
            });
        }
    }, []);

    const pasteClipboard = useCallback(() => {
        if (!fabricRef.current || !clipboardRef.current) return;
        clipboardRef.current.clone().then((cloned: any) => {
            const canvas = fabricRef.current!;
            canvas.discardActiveObject();
            cloned.set({
                left: cloned.left + 20,
                top: cloned.top + 20,
                evented: true,
            });
            if (cloned.type === 'activeSelection') {
                cloned.canvas = canvas;
                cloned.forEachObject((obj: any) => canvas.add(obj));
                cloned.setCoords();
            } else {
                canvas.add(cloned);
            }
            clipboardRef.current.top += 20;
            clipboardRef.current.left += 20;
            canvas.setActiveObject(cloned);
            canvas.requestRenderAll();
        });
    }, []);

    const applyPointCrop = () => {
        if (!fabricRef.current || croppingPoints.length < 3) return;
        const canvas = fabricRef.current;
        const active = canvas.getActiveObject();
        if (active && (active.type === 'image' || active.type === 'FabricImage')) {
            const poly = new Polyline(croppingPoints, { fill: 'white', absolutePositioned: true } as any);
            active.set('clipPath', poly);
            canvas.renderAll();
        }
        canvas.getObjects().filter((o: any) => o.name === 'crop_marker').forEach(m => canvas.remove(m));
        setIsCroppingMode(false);
        setCroppingPoints([]);
        canvas.renderAll();
    };

    const undo = useCallback(() => {
        if (historyIndex <= 0 || !fabricRef.current) return;
        const newIdx = historyIndex - 1;
        fabricRef.current.loadFromJSON(JSON.parse(history[newIdx])).then(() => {
            fabricRef.current?.renderAll();
        });
        historyRef.current = newIdx;
        setHistoryIndex(newIdx);
    }, [historyIndex, history]);

    const redo = useCallback(() => {
        if (historyIndex >= history.length - 1 || !fabricRef.current) return;
        const newIdx = historyIndex + 1;
        fabricRef.current.loadFromJSON(JSON.parse(history[newIdx])).then(() => {
            fabricRef.current?.renderAll();
        });
        historyRef.current = newIdx;
        setHistoryIndex(newIdx);
    }, [historyIndex, history]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!e.key) return; // Protege contra eventos anómalos
            
            // Inspecciona exactamente dónde está el cursor
            const activeEl = document.activeElement;
            const isInput = activeEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName.toUpperCase());
            
            // Inspecciona si el objeto activo propio de Fabric está en modo edición
            const activeObj = fabricRef.current?.getActiveObject() as any;
            const isEditingText = activeObj && activeObj.isEditing;
            
            // Si el usuario está escribiendo, bloqueamos la ejecución de atajos para no matar su texto.
            if (isInput || isEditingText) return;

            const key = e.key.toLowerCase();
            
            // Movement keys (Arrow keys)
            if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key) && activeObj) {
                e.preventDefault();
                const step = e.shiftKey ? 10 : 1;
                let { top = 0, left = 0 } = activeObj;
                
                if (key === 'arrowup') top -= step;
                else if (key === 'arrowdown') top += step;
                else if (key === 'arrowleft') left -= step;
                else if (key === 'arrowright') left += step;
                
                activeObj.set({ left, top });
                activeObj.setCoords();
                fabricRef.current?.renderAll();
                fabricRef.current?.fire('object:modified', { target: activeObj });
                return;
            }
            
            if (key === 'delete' || key === 'backspace') {
                e.preventDefault();
                deleteActive();
            } else if ((e.ctrlKey || e.metaKey) && key === 'c') {
                e.preventDefault();
                copyActive();
            } else if ((e.ctrlKey || e.metaKey) && key === 'v') {
                e.preventDefault();
                pasteClipboard();
            } else if ((e.ctrlKey || e.metaKey) && key === 'z' && !e.shiftKey) {
                e.preventDefault();
                undo();
            } else if ((e.ctrlKey || e.metaKey) && (key === 'y' || (key === 'z' && e.shiftKey))) {
                e.preventDefault();
                redo();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [deleteActive, copyActive, pasteClipboard, undo, redo]);

    const saveToMemory = async () => {
        if (!fabricRef.current) return;
        setIsSaving(true);
        try {
            const finalImage = fabricRef.current.toDataURL({ multiplier: 2, format: 'png', quality: 1 });
            const updatedClient = {
                ...activeClient,
                brandAssets: { ...activeClient?.brandAssets, lastEdit: new Date().toISOString() }
            };
            await updateClient(updatedClient);
            await new Promise(r => setTimeout(r, 600));
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (err) {
            console.error('Error saving', err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleSuggestCopy = async () => {
        const active = fabricRef.current?.getActiveObject() as any;
        if (!active || !['i-text', 'textbox', 'text'].includes(active.type)) return;
        
        try {
            const KERNEL_URL = "";
            const res = await axios.post(`${KERNEL_URL}/api/generate/copy`, {
                current_copy: active.text,
                client_id: activeClient?.id,
                client_context: activeClient,
                objective: "CONVERSION",
                tone: "persuasive"
            });
            if (res.data?.suggestion) {
                active.set('text', res.data.suggestion.toUpperCase());
                fabricRef.current?.renderAll();
                setSelectedObject({ ...active.toObject(['id', 'name']), type: active.type, _ref: active });
            }
        } catch (err) {
            console.error('AI Refinement failed', err);
        }
    };

    const exportCanvas = () => {
        if (!fabricRef.current) return;
        const dataUrl = fabricRef.current.toDataURL({ multiplier: 3, format: 'png', quality: 1 });
        const link = document.createElement('a');
        link.download = `${activeClient?.name || 'imaginaria'}_export.png`;
        link.href = dataUrl;
        link.click();
    };

    const applyCanvasPreset = (w: number, h: number) => {
        const canvas = fabricRef.current;
        if (!canvas) return;

        setProjectSize({ w, h });
        
        // Auto-scale the generated image to completely cover the new format without leaving blank spots
        const objects = canvas.getObjects();
        const bgImg = objects.find((o: any) => o.name === 'Background' || o.name === 'Imagen');
        if (bgImg) {
            const scale = Math.max(w / bgImg.width!, h / bgImg.height!);
            bgImg.set({
                scaleX: scale,
                scaleY: scale,
                originX: 'center',
                originY: 'center',
                left: w / 2,
                top: h / 2,
                angle: 0
            });
            bgImg.setCoords();
            canvas.moveObjectTo(bgImg, 0);
        }
        
        canvas.renderAll();
        // Delay fitToScreen slightly to ensure projectSize is applied
        setTimeout(() => fitToScreen(), 50);
    };

    const addBrandLogo = useCallback(async () => {
        if (!fabricRef.current || !activeClient?.logo) return;
        const canvas = fabricRef.current;
        const url = activeClient.logo;
        try {
            const isDataUrl = url.startsWith('data:');
            
            // Promise-based image load to ensure it's loaded before parsing with Fabric
            const imgEl = new Image();
            imgEl.crossOrigin = isDataUrl ? null : 'anonymous';
            imgEl.src = url;
            
            await new Promise((resolve, reject) => {
                imgEl.onload = resolve;
                imgEl.onerror = () => reject(new Error(`Failed to load image at ${url}`));
            });
            
            const img = new FabricImage(imgEl);
            
            // Calculate proper scale ensuring the logo is legible but un-intrusive
            const scale = (Math.min(canvas.width!, canvas.height!) * 0.18) / img.width!;
            
            img.set({
                scaleX: scale,
                scaleY: scale,
                originX: 'center',
                originY: 'center',
                left: canvas.width / 2,
                top: canvas.height / 2,
                selectable: true,
                evented: true,
                name: 'Brand Logo'
            });
            img.setCoords();
            canvas.add(img);
            canvas.setActiveObject(img);
            canvas.renderAll();
        } catch (e) {
            console.error('Failed to add brand logo', e);
        }
    }, [activeClient]);

    // ─── Render ───────────────────────────────────────────────────────────
    return (
        <div className="fixed inset-0 z-[400] bg-[#060608] flex flex-col font-sans select-none overflow-hidden">
            {/* Ambient Background */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-0 left-[30%] w-[500px] h-[300px] bg-indigo-700/10 rounded-full blur-[100px]" />
                <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-violet-700/10 rounded-full blur-[120px]" />
            </div>

            {/* ── Header ── */}
            <header className="min-h-[60px] py-2 lg:py-0 border-b border-white/[0.06] flex flex-wrap items-center justify-between px-6 bg-black/50 backdrop-blur-3xl z-20 relative flex-shrink-0 gap-4 overflow-x-hidden">
                <div className="flex items-center gap-5">
                    <motion.button
                        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                        onClick={onClose}
                        className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-zinc-400 hover:text-white transition-all border border-white/5"
                    >
                        <ChevronLeft size={18} />
                    </motion.button>

                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-white font-black text-base tracking-tight">Suite Imaginaria</h2>
                            <span className="text-zinc-700 text-sm">/</span>
                            <span className="text-indigo-400 text-sm font-bold">{activeClient?.name}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[8px] font-black uppercase tracking-widest text-indigo-500 flex items-center gap-1">
                                <Sparkles size={8} /> Powered by Imaginaria Engine
                            </span>
                            <span className="text-zinc-800">·</span>
                            <span className="text-[8px] font-bold text-zinc-600 uppercase">{projectSize.w} × {projectSize.h}px</span>
                            <span className="text-zinc-800">·</span>
                            <span className="text-[8px] font-bold text-zinc-600 uppercase">{zoom}%</span>
                        </div>
                    </div>
                </div>

                {/* Center: Format Presets with visual aspect ratios */}
                <div className="flex items-center gap-0.5 bg-black/40 border border-white/[0.06] rounded-2xl p-1">
                    {PRESETS.filter(p => p.name !== 'Custom').map(p => {
                        const isActive = projectSize.w === p.width && projectSize.h === p.height;
                        // Visualize ratio as a mini rectangle
                        const maxDim = 18;
                        const ratio = p.width / p.height;
                        const rW = ratio >= 1 ? maxDim : Math.round(maxDim * ratio);
                        const rH = ratio >= 1 ? Math.round(maxDim / ratio) : maxDim;
                        return (
                            <motion.button
                                key={p.name}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => applyCanvasPreset(p.width, p.height)}
                                title={`${p.name} — ${p.width}×${p.height}px`}
                                className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-xl transition-all ${isActive
                                    ? 'bg-indigo-500/20 text-indigo-400'
                                    : 'text-zinc-600 hover:bg-white/6 hover:text-zinc-300'
                                    }`}
                            >
                                {/* Mini aspect ratio visual */}
                                <div
                                    className={`border rounded-[2px] flex-shrink-0 ${isActive ? 'border-indigo-400' : 'border-zinc-700'}`}
                                    style={{ width: rW, height: rH }}
                                />
                                <span className="text-[7px] font-black uppercase tracking-widest leading-none">{p.name}</span>
                                <span className={`text-[6px] font-bold leading-none ${isActive ? 'text-indigo-400' : 'text-zinc-700'}`}>{p.label}</span>
                            </motion.button>
                        );
                    })}
                </div>

                {/* Right: Actions */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex bg-zinc-900/50 p-1 rounded-2xl border border-white/5">
                        <button onClick={undo} disabled={historyIndex <= 0}
                            className="p-2 text-zinc-500 hover:text-white disabled:opacity-20 transition-colors rounded-xl">
                            <Undo size={16} />
                        </button>
                        <button onClick={redo} disabled={historyIndex >= history.length - 1}
                            className="p-2 text-zinc-500 hover:text-white disabled:opacity-20 transition-colors rounded-xl">
                            <Redo size={16} />
                        </button>
                    </div>

                    <div className="h-7 w-px bg-white/5" />

                    <motion.button
                        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        onClick={saveToMemory} disabled={isSaving}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${saveSuccess ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                            : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                            }`}
                    >
                        {isSaving ? <><Loader2 size={14} className="animate-spin" /> Guardando...</>
                            : saveSuccess ? <><CheckCircle size={14} /> Guardado</>
                                : <><Save size={14} /> Guardar</>}
                    </motion.button>

                    <motion.button
                        whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(99,102,241,0.4)' }}
                        whileTap={{ scale: 0.98 }}
                        onClick={exportCanvas}
                        className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg"
                    >
                        <Download size={14} /> Exportar
                    </motion.button>
                    {onComplete && (
                        <motion.button
                            whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(16,185,129,0.4)' }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => {
                                if (fabricRef.current) {
                                  const dataUrl = fabricRef.current.toDataURL({ multiplier: 2, format: 'png', quality: 1 });
                                  onComplete(dataUrl);
                                }
                            }}
                            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg ml-2"
                        >
                            <CheckCircle size={14} /> Listo
                        </motion.button>
                    )}
                </div>
            </header>

            {/* ── Main Body ── */}
            <div className="flex-1 flex overflow-hidden">

                {/* Toolbar */}
                <VisualToolbar
                    addText={addText}
                    addRect={addRect}
                    addCircle={addCircle}
                    addTriangle={addTriangle}
                    addStar={addStar}
                    addPolygon={addPolygon}
                    addLine={addLine}
                    addArrow={addLine}
                    setBackgroundColor={(c) => { if (fabricRef.current) { fabricRef.current.backgroundColor = c; fabricRef.current.renderAll(); } }}
                    startPointCrop={() => { setIsCroppingMode(true); setIsDrawingMode(false); setIsPanningMode(false); }}
                    isCroppingMode={isCroppingMode}
                    isPanningMode={isPanningMode}
                    setIsPanningMode={setIsPanningMode}
                    isDrawingMode={isDrawingMode}
                    setIsDrawingMode={setIsDrawingMode}
                    recenterCanvas={() => fitToScreen()}
                    handleClearCanvas={() => { fabricRef.current?.clear(); fabricRef.current?.renderAll(); }}
                    showAssets={() => setShowAssetLibrary(true)}
                    onUploadImage={addImage}
                    activeColor={activeClient?.color || '#6366f1'}
                />

                {/* Canvas Area */}
                <main
                    ref={containerRef}
                    className="flex-1 relative overflow-hidden flex items-center justify-center"
                    style={{
                        background: 'radial-gradient(circle at center, #0d0d12 0%, #060608 100%)',
                        backgroundImage: `linear-gradient(rgba(255,255,255,0.03) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.03) 2px, transparent 2px)`,
                        backgroundSize: '80px 80px'
                    }}
                >
                    <div
                        className="relative shadow-[0_40px_100px_rgba(0,0,0,0.8)] isolate"
                        style={{ 
                            width: '100%', 
                            height: '100%',
                            backgroundColor: 'transparent'
                        }}
                    >
                        {/* Virtual Work Area Background (Centering indicator) */}
                        <div 
                            id="virtual-work-area"
                            className="absolute pointer-events-none bg-white opacity-100"
                            style={{
                                width: projectSize.w,
                                height: projectSize.h,
                                left: 0,
                                top: 0,
                                transformOrigin: '0 0',
                                zIndex: -1
                            }}
                        />
                        <div className="absolute inset-0 z-10 w-full h-full">
                            <canvas ref={canvasRef} />
                        </div>

                        {/* Safe Zones Overlay */}
                        <AnimatePresence>
                            {showSafeZones && format === '9:16' && (
                                <motion.div 
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                    className="absolute inset-0 pointer-events-none z-10"
                                >
                                    {/* Bottom Info Zone (Handles/Music/Caption) */}
                                    <div className="absolute bottom-0 inset-x-0 h-[25%] bg-gradient-to-t from-black/40 to-transparent flex items-end p-4">
                                        <div className="w-full h-20 border border-white/20 border-dashed rounded-lg flex items-center justify-center">
                                            <span className="text-[8px] font-black text-white/40 uppercase">Zona de Interface (Caption/Audio)</span>
                                        </div>
                                    </div>
                                    {/* Right Interaction Zone (Like/Comment/Share) */}
                                    <div className="absolute right-0 top-[40%] bottom-[25%] w-[18%] flex flex-col gap-4 items-center p-2">
                                        {[1,2,3,4].map(i => (
                                            <div key={i} className="w-8 h-8 rounded-full border border-white/20 border-dashed" />
                                        ))}
                                        <span className="text-[6px] font-black text-white/40 uppercase rotate-90 mt-4">Interacción</span>
                                    </div>
                                    {/* Top Header Zone */}
                                    <div className="absolute top-0 inset-x-0 h-[8%] border-b border-white/20 border-dashed flex items-center justify-center">
                                         <span className="text-[8px] font-black text-white/40 uppercase">Stories UI</span>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Crop Mode UI Overlay */}
                        <AnimatePresence>
                            {isCroppingMode && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 20 }}
                                    className="absolute bottom-6 inset-x-0 flex justify-center pointer-events-none"
                                >
                                    <div className="flex items-center gap-4 px-6 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase shadow-2xl pointer-events-auto border border-indigo-400/30">
                                        <Scissors size={14} />
                                        Haz clic para añadir puntos · {croppingPoints.length} puntos
                                        <button
                                            onClick={applyPointCrop}
                                            disabled={croppingPoints.length < 3}
                                            className="ml-2 px-4 py-1.5 bg-white text-indigo-700 rounded-full hover:bg-indigo-50 disabled:opacity-50 transition-all"
                                        >
                                            Finalizar
                                        </button>
                                        <button onClick={() => { setIsCroppingMode(false); setCroppingPoints([]); fabricRef.current?.getObjects().filter((o: any) => o.name === 'crop_marker').forEach(m => fabricRef.current?.remove(m)); fabricRef.current?.renderAll(); }}
                                            className="px-3 py-1.5 bg-white/20 rounded-full hover:bg-white/30">
                                            Cancelar
                                        </button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* HUD */}
                    <div className="absolute top-4 left-4 flex flex-col gap-3 pointer-events-none">
                        <div className="bg-black/60 backdrop-blur-xl px-3 py-1.5 rounded-xl border border-white/5 text-[8px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse shadow-[0_0_8px_#6366f1]" />
                            {activeClient?.brandAssets?.logos?.length ?? 0} assets · {layers.length} capas
                        </div>

                        {/* Safe Zones Toggle HUD */}
                        {format === '9:16' && (
                            <button 
                                onClick={() => setShowSafeZones(!showSafeZones)}
                                className="bg-white/10 hover:bg-white/20 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10 text-[9px] font-black text-white uppercase tracking-widest pointer-events-auto flex items-center gap-2 shadow-xl"
                            >
                                <Sparkles size={12} className={showSafeZones ? 'text-indigo-400' : 'text-zinc-500'} />
                                {showSafeZones ? 'Ocultar Zonas Seguras' : 'Mostrar Zonas Seguras (Reel/Story)'}
                            </button>
                        )}
                    </div>

                    {/* The copy assistant floating box is removed to fully integrate it into the bottom Brand Toolkit. */}

                    {/* Floating Brand Toolkit (Bottom Center) - Refined for premium look and responsiveness */}
                    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[40] flex flex-wrap items-center justify-center gap-2.5 px-4 py-2.5 rounded-[2rem] bg-[#0c0c14]/90 backdrop-blur-3xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6),0_0_30px_rgba(99,102,241,0.1)] max-w-[90vw] overflow-hidden transition-all hover:bg-[#0c0c14]/95">
                        <div className="flex items-center gap-2 mx-1 shrink-0">
                            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                                <Sparkles size={14} className="text-white" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest leading-none">Toolkit</span>
                                <span className="text-[10px] text-zinc-100 font-bold mt-1 truncate max-w-[80px] leading-none" style={{ color: activeClient?.color }}>{activeClient?.name}</span>
                            </div>
                        </div>
                        
                        <div className="w-px h-8 bg-white/10 mx-1 hidden sm:block" />
                        
                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                            <button 
                                onClick={addBrandLogo}
                                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 transition-all group shrink-0"
                            >
                                <div className="w-6 h-6 rounded bg-black/40 overflow-hidden flex items-center justify-center relative shadow-inner">
                                    <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'conic-gradient(#fff 90deg, #000 90deg 180deg, #fff 180deg 270deg, #000 270deg)', backgroundSize: '6px 6px' }}></div>
                                    <img src={activeClient?.logo} alt="Logo" className="w-full h-full object-contain relative z-10 drop-shadow-lg group-hover:scale-110 transition-transform" />
                                </div>
                                <span className="text-[9px] font-black text-white uppercase tracking-wider">Inyectar Logo</span>
                            </button>

                            <button 
                                onClick={() => {
                                    if (fabricRef.current && activeClient?.color && selectedObject) {
                                        selectedObject.set('fill', activeClient.color);
                                        fabricRef.current.requestRenderAll();
                                    } else if (!selectedObject) {
                                        alert('Selecciona un objeto primero para aplicar el color.');
                                    }
                                }}
                                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all group shrink-0"
                            >
                                <div className="w-3.5 h-3.5 rounded-full border border-white/20 shadow-[0_0_10px_rgba(0,0,0,0.5)]" style={{ background: activeClient?.color || '#fff' }} />
                                <span className="text-[9px] font-black text-zinc-300 uppercase tracking-wider group-hover:text-white transition-colors">
                                    Teñir Objeto
                                </span>
                            </button>

                            {initialText && (
                                <button 
                                    onClick={() => {
                                        if (!fabricRef.current) return;
                                        const width = Math.min(projectSize.w * 0.8, 800);
                                        // Standard subtitle/overlay style
                                        const text = new IText(initialText, {
                                            left: projectSize.w / 2,
                                            top: projectSize.h * 0.8, // Positioned near the bottom but a bit more up
                                            width: width,
                                            fontFamily: activeClient?.brandAssets?.fonts?.[0] || 'Outfit',
                                            fill: '#ffffff',
                                            backgroundColor: 'rgba(0,0,0,0.85)',
                                            fontSize: 48, 
                                            fontWeight: 900,
                                            textAlign: 'center',
                                            originX: 'center', originY: 'center',
                                            name: 'Copy IA Frontal',
                                            padding: 25,
                                            charSpacing: -10,
                                            lineHeight: 1.1
                                        } as any);
                                        fabricRef.current.add(text);
                                        fabricRef.current.setActiveObject(text);
                                        fabricRef.current.renderAll();
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 bg-white rounded-2xl hover:bg-zinc-100 text-zinc-900 transition-all group shrink-0 shadow-xl"
                                >
                                    <Sparkles size={14} className="text-indigo-600 group-hover:rotate-12 transition-transform" />
                                    <span className="text-[10px] font-black uppercase tracking-wider">
                                        Pegar Copy
                                    </span>
                                </button>
                            )}
                        </div>
                    </div>

                </main>

                {/* Inspector Panel */}
                <aside className="w-[300px] border-l border-white/[0.06] bg-[#09090e]/90 backdrop-blur-2xl flex flex-col overflow-y-auto custom-scrollbar z-10">
                    <div className="p-6 flex-1 space-y-0">
                        <VisualInspector
                            selectedObject={selectedObject}
                            onUpdateProperty={updateProperty}
                            onDelete={deleteActive}
                            onFlipX={() => updateProperty('flipX', !selectedObject?.flipX)}
                            onFlipY={() => updateProperty('flipY', !selectedObject?.flipY)}
                            onRefineEdges={() => alert('AI Edge Refinement: Próximamente')}
                            onSuggestCopy={handleSuggestCopy}
                        />
                        <VisualLayers
                            layers={layers}
                            selectedId={selectedObject?.id}
                            onSelect={(id) => {
                                const obj = fabricRef.current?.getObjects().find((o: any) => o.id === id);
                                if (obj) { fabricRef.current?.setActiveObject(obj); fabricRef.current?.requestRenderAll(); }
                            }}
                            onDelete={(id) => {
                                const obj = fabricRef.current?.getObjects().find((o: any) => o.id === id);
                                if (obj) { fabricRef.current?.remove(obj); fabricRef.current?.requestRenderAll(); }
                            }}
                            onToggleVisibility={(id) => {
                                const obj = fabricRef.current?.getObjects().find((o: any) => o.id === id);
                                if (obj) { obj.visible = !obj.visible; fabricRef.current?.requestRenderAll(); }
                            }}
                            onToggleLock={() => { }}
                            onMoveUp={() => { }}
                            onMoveDown={() => { }}
                        />
                        <div className="h-10" /> {/* Extra bottom padding to prevent overlap with standard browser UI */}
                    </div>
                </aside>
            </div>

            {/* Asset Library Modal */}
            <AnimatePresence>
                {showAssetLibrary && (
                    <VisualAssetLibrary
                        onAddAsset={(url) => { addImage(url); setShowAssetLibrary(false); }}
                        onClose={() => setShowAssetLibrary(false)}
                    />
                )}
            </AnimatePresence>

            {/* Context Menu Modal Overlays */}
            <AnimatePresence>
                {contextMenu && contextMenu.visible && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="fixed z-[500] bg-[#141419] border border-white/10 shadow-2xl rounded-xl py-2 overflow-hidden flex flex-col min-w-[180px]"
                        style={{ top: contextMenu.y, left: contextMenu.x }}
                    >
                        {contextMenu.obj ? (
                            <>
                                <button className="px-4 py-2 text-left text-xs font-bold text-white hover:bg-white/10 flex items-center gap-2 transition-colors"
                                    onClick={() => { copyActive(); setContextMenu(null); }}>
                                    Copiar
                                </button>
                                <button className="px-4 py-2 text-left text-xs font-bold text-white hover:bg-white/10 flex items-center gap-2 transition-colors"
                                    onClick={() => { pasteClipboard(); setContextMenu(null); }}>
                                    Pegar
                                </button>
                                <button className="px-4 py-2 text-left text-xs font-bold text-white hover:bg-white/10 flex items-center gap-2 transition-colors"
                                    onClick={() => { 
                                        const c = fabricRef.current;
                                        const obj = contextMenu.obj;
                                        if(c && obj) { c.bringObjectForward(obj); c.renderAll(); }
                                        setContextMenu(null); 
                                    }}>
                                    Traer al frente
                                </button>
                                <button className="px-4 py-2 text-left text-xs font-bold text-white hover:bg-white/10 flex items-center gap-2 transition-colors"
                                    onClick={() => { 
                                        const c = fabricRef.current;
                                        const obj = contextMenu.obj;
                                        if(c && obj) { c.sendObjectBackwards(obj); c.renderAll(); }
                                        setContextMenu(null); 
                                    }}>
                                    Enviar al fondo
                                </button>
                                <div className="h-px bg-white/10 my-1"/>
                                <button className="px-4 py-2 text-left text-xs font-bold text-red-400 hover:bg-red-400/10 flex items-center gap-2 transition-colors"
                                    onClick={() => { deleteActive(); setContextMenu(null); }}>
                                    Eliminar
                                </button>
                            </>
                        ) : (
                            <>
                                <button className="px-4 py-2 text-left text-xs font-bold text-white hover:bg-white/10 flex items-center gap-2 transition-colors"
                                    onClick={() => { pasteClipboard(); setContextMenu(null); }}>
                                    Pegar
                                </button>
                                <button className="px-4 py-2 text-left text-xs font-bold text-white hover:bg-white/10 flex items-center gap-2 transition-colors"
                                    onClick={() => { fitToScreen(); setContextMenu(null); }}>
                                    Centrar vista
                                </button>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

// Inline Loader icon to avoid duplicate export issue
function Loader2({ size = 24, className = '' }) {
    return (
        <svg className={className} xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
    );
}
