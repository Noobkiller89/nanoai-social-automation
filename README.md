# NanoAI — Social & Ads Automation Platform

Custom platform to **automate publishing and ad management across social networks through their official APIs** (Meta, Google Ads, TikTok), with AI-assisted copywriting, creative generation and an in-browser visual editor. Built for small and medium businesses; NanoAI Solutions is the brand under which it is offered to SMEs in Quito, Ecuador.

> Public showcase copy: credentials, client data and databases were removed. Demo tokens and passwords in the code are placeholders (`change-me`, `DEMO_TOKEN`). Configure real secrets through environment variables.

## Architecture
- **Kernel (Python / FastAPI)** — `kernel/orchestrator.py` (~3,400 lines): REST API, workspaces/clients, scheduler, performance guard, memory engine, vault for credentials, remote bridge, Telegram alerts.
  - `kernel/integrations/` — `meta_api.py`, `google_ads_api.py`, `tiktok_api.py`
  - `kernel/agents/` — copywriter agent and agent nodes
  - `kernel/video_engine.py`, `creative_brief_generator.py`, `scheduler_engine.py`, `simulator_engine.py`, `data_engine.py`
- **Dashboard (Next.js / React / TypeScript / Tailwind)** — `ui/`: executive summary, campaigns, performance and AI alerts, autopilot, accounts manager, copywriter studio, image creator, video studio, organic studio, creative pipeline, agent memory, integrations, KPI settings, multi-workspace onboarding and ES/EN language support.
- **Visual Lab editor ("Imaginaria")** — `ui/src/components/imaginaria/`: a Photoshop-style canvas editor with layers, toolbar, inspector and asset library, used to compose ad and post creatives.

## Run locally
```
pip install -r requirements.txt
python launch.py
cd ui && npm install && npm run dev
```
Set `TELEGRAM_BOT_TOKEN` and API credentials as environment variables.

## Stack
Python, FastAPI, Next.js, React, TypeScript, Tailwind, fabric.js canvas editing, Meta Marketing API, Google Ads API, TikTok Ads API, Telegram Bot API.

Author: Erick Ricaurte — Quito, Ecuador.
