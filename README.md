# NanoAI — Social Media & Ads Automation Platform

> **Showcase copy.** Credentials, client data and databases were removed. Any token or password in the code is a demo placeholder (`DEMO_TOKEN`, `change-me`). Real secrets go in environment variables. The platform runs in a **demo mode** with simulated accounts, so it can be explored without any API key.

NanoAI is a custom platform I built to **publish content and manage advertising on social networks through their official APIs**, with AI-assisted copywriting, image and video generation, an alert system and a Photoshop-style visual editor. It is the software behind **NanoAI Solutions**, the brand I use to offer automation to small businesses in Quito, Ecuador.

## What problem it solves
A small business usually has several ad accounts (Meta, Google, TikTok, YouTube) and no time to open each dashboard, compare results, write copy and design creatives. NanoAI puts all of that in one panel:
1. connect accounts (OAuth or token, stored encrypted);
2. sync metrics from every platform into one normalized model;
3. detect under-performing campaigns and alert the owner (dashboard + Telegram);
4. generate copy, hashtags, images and short videos with AI;
5. edit the creative in the built-in visual editor;
6. publish, or let an **autopilot** propose actions that a human approves.

## Architecture

```
┌────────────────────────────┐        ┌──────────────────────────────────┐
│  Dashboard (Next.js 14)    │  REST  │  Kernel (Python / FastAPI)       │
│  React 18 + TypeScript     │◄──────►│  orchestrator.py  (86 endpoints) │
│  Tailwind · fabric.js      │        │  ├─ ads_integration  (gateway)   │
│  ES / EN                   │        │  ├─ integrations/ meta·google·   │
└────────────────────────────┘        │  │                tiktok·youtube │
                                      │  ├─ data_engine  (normalize+store)│
                                      │  ├─ scheduler_engine (APScheduler)│
                                      │  ├─ performance_guard (alerts)   │
                                      │  ├─ memory_engine (SQLite)       │
                                      │  ├─ vault (Fernet encryption)    │
                                      │  ├─ agents/ copywriter · nodes   │
                                      │  ├─ video_engine (TTS + moviepy) │
                                      │  └─ cloud_bridge (Gemini)        │
                                      └──────────────────────────────────┘
```

### Kernel (`kernel/`)
| Module | What it does |
|---|---|
| `orchestrator.py` | FastAPI app, ~3,400 lines, 86 routes: workspaces and clients, integrations, metrics, content, creator, copy, publishing, backups, autopilot, memory, OAuth connect/callback. |
| `ads_integration.py` | The **single gateway** the rest of the system calls. Decides: demo token → demo engine; real credentials → real API. Includes token validation, account listing, multi-platform sync and budget/status updates. |
| `integrations/` | `meta_api.py`, `google_ads_api.py`, `tiktok_api.py`: one client per platform. Budget and ad-set bid updates for Meta and Google, status changes for TikTok, YouTube channel sync. |
| `data_engine.py` | Extracts data from the APIs, normalizes Meta / Google / TikTok insights to one schema and persists them. |
| `scheduler_engine.py` | APScheduler cron jobs that re-sync every workspace on a schedule. |
| `performance_guard.py` | Analyses sync results and raises low-performance alerts. Alerts are exposed in the dashboard and sent through the Telegram bot. |
| `vault.py` | Stores platform tokens **encrypted with Fernet** (SQLAlchemy models for accounts and tokens). |
| `memory_engine.py` | Persists AI conversations, session history and per-project memory in SQLite, so the assistant keeps context between restarts. |
| `agents/` | `copywriter_agent.py` (ad copy by platform, tone and audience, plus a critique mode), `sovereign_nodes.py` (a "scout" node that watches real metrics and suggests opportunities), `dna_protocol.py` (guided briefing sequence). |
| `creative_brief_generator.py` | Analyses what worked in a campaign and writes a creative brief to iterate on the winner. |
| `video_engine.py` | Short-video pipeline: upload media, text-to-speech narration (`edge-tts`), subtitles, render with `moviepy`, status polling. |
| `cloud_bridge.py` | Unified wrapper over Gemini for text, JSON and image generation. |
| `simulator_engine.py`, `ads_demo.py` | Demo mode: simulated clients and API responses for Meta, Google, TikTok and YouTube. |
| `telegram_bot.py` | Operator alerts and commands over Telegram. |
| `remote_bridge.py` | Launcher that starts kernel and UI and can expose them through a Cloudflare tunnel with a small GUI. |
| `config_manager.py` | Tunable limits (batch size and delay per platform, target ROAS/CPA) read from environment variables. |

### Dashboard (`ui/src/components/dashboard/`)
Executive summary · Campaigns · Performance · Performance alerts · Autopilot (propose → human approves) · Accounts manager · Integrations · KPI settings · Company settings · **Copywriter Studio** · **Image Creator Studio** · **Video Studio** · **Organic Studio** (captions and hashtags) · **Creative Pipeline** · Agent memory · Tactical archive · Wall of success · AI assistant · multi-workspace onboarding (agency and single-business modes) · Spanish/English.

### Visual Lab editor — "Imaginaria" (`ui/src/components/imaginaria/`)
A Photoshop-style editor that runs in the browser on **fabric.js**, used to compose the creatives for posts, ads and stories.
- **Canvas and tools:** text, shapes, images, crop, rotate, flip, zoom and "center view".
- **Layers panel:** reorder, bring to front / send to back, group.
- **Inspector:** font family, spacing and line height, italic, opacity, stroke color and width, shadow, blur, gradients, alignment, delete.
- **Asset library:** upload and reuse validated brand assets and logos; one click to inject the client's logo.
- **History:** undo / redo and copy / paste of objects, plus an AI "refine edges" action.
- **Export:** image export, including a stories layout, and "paste copy" to bring AI-generated text onto the canvas.
(About 2,100 lines across `VisualLabEditor`, `VisualToolbar`, `VisualLayers`, `VisualInspector` and `VisualAssetLibrary`.)

## Key design decisions
- **One gateway for every API call** (`ads_integration.py`): the rest of the code never knows if an account is real or demo.
- **Tokens are never stored in clear text**: Fernet encryption in the vault, tokens only in memory during a call.
- **Human in the loop**: the autopilot proposes, a person approves.
- **Rate-limit awareness**: batch sizes and delays per platform are configurable, and a pool of API credentials can rotate to avoid saturating one app.
- **Demo mode first**: new users and tests work with simulated data.

## Stack
Python 3 · FastAPI · SQLAlchemy · APScheduler · Pydantic · Gemini (google-genai) · Meta Marketing API · Google Ads API · TikTok Ads API · YouTube API · Telegram Bot API · edge-tts · moviepy · Next.js 14 · React 18 · TypeScript · Tailwind · fabric.js · Cloudflare Tunnel

## Run locally
```bash
pip install -r requirements.txt
python launch.py            # starts the kernel
cd ui && npm install && npm run dev
```
Environment variables (examples): `TELEGRAM_BOT_TOKEN`, `GEMINI_API_KEY`, platform credentials. See `API_RESOURCES.md` for the endpoint catalog and `MANUAL_NANOAI_v3_*.html` for the user manual (Spanish).

## Status
Working platform offered to small-business clients; this repository is a cleaned showcase of the code.

A venture of **Marshall Angle LLC**. Author: **Erick Ricaurte** — Quito, Ecuador · NanoAI Solutions
