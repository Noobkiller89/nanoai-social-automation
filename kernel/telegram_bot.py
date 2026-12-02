import asyncio
import os
import json
import uuid
import tempfile
import httpx
from typing import Optional, Dict, Any
from .cloud_bridge import bridge

TELEGRAM_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")

class TelegramBot:
    def __init__(self, token: Optional[str] = None):
        self.token = token or self._load_token() or TELEGRAM_TOKEN
        self.base_url = f"https://api.telegram.org/bot{self.token}" if self.token else ""
        self.last_chat_id = None
        self.offset = 0
        self.running = False
        self.session = None

    def _load_token(self) -> Optional[str]:
        paths = ["kernel/.data/telegram_config.json", "kernel/data/telegram_config.json"]
        for path in paths:
            if os.path.exists(path):
                try:
                    with open(path, "r", encoding="utf-8") as f:
                        data = json.load(f)
                        token = data.get("telegram_token")
                        if token:
                            return token
                except Exception:
                    pass
        return None

    async def send_notification(self, message: str, chat_id: Optional[int] = None):
        """Sends a message to the specified chat_id or the last active chat_id."""
        if not self.session:
            self.session = httpx.AsyncClient(timeout=30.0)

        target_chat = chat_id or self.last_chat_id
        if not target_chat:
            try:
                for p in ["kernel/.data/last_chat_id.txt", "kernel/data/last_chat_id.txt"]:
                    if os.path.exists(p):
                        with open(p, "r") as f:
                            target_chat = int(f.read().strip())
                            self.last_chat_id = target_chat
                            break
            except Exception:
                pass
        
        if not target_chat:
            print("[TELEGRAM] No active chat_id registered to send notification.")
            return False

        try:
            url = f"{self.base_url}/sendMessage"
            payload = {
                "chat_id": target_chat,
                "text": message,
                "parse_mode": "Markdown"
            }
            res = await self.session.post(url, json=payload)
            return res.status_code == 200
        except Exception as e:
            print(f"[TELEGRAM] Error sending notification: {e}")
            return False

    async def send_photo(self, photo_path: str, caption: str, chat_id: Optional[int] = None):
        """Sends a photo with a caption to Telegram."""
        if not self.session:
            self.session = httpx.AsyncClient(timeout=30.0)

        target_chat = chat_id or self.last_chat_id
        if not target_chat:
            return False

        try:
            url = f"{self.base_url}/sendPhoto"
            with open(photo_path, "rb") as photo_file:
                files = {"photo": photo_file}
                data = {"chat_id": target_chat, "caption": caption, "parse_mode": "Markdown"}
                res = await self.session.post(url, data=data, files=files)
                return res.status_code == 200
        except Exception as e:
            print(f"[TELEGRAM] Error sending photo: {e}")
            return False

    async def start(self):
        """Starts the Telegram polling loop in the background."""
        if not self.token:
            print("[TELEGRAM] No hay token de Telegram configurado. Esperando enlace...")
            return
        if self.running:
            return
        self.running = True
        self.session = httpx.AsyncClient(timeout=30.0)
        print(f"[TELEGRAM] Bot iniciado y listo para recibir comandos con token: {self.token[:6]}...")
        asyncio.create_task(self._poll_loop())

    async def stop(self):
        self.running = False
        if self.session:
            await self.session.aclose()

    async def _poll_loop(self):
        while self.running:
            try:
                url = f"{self.base_url}/getUpdates"
                params = {"offset": self.offset, "timeout": 2}
                res = await self.session.get(url, params=params)
                if res.status_code == 200:
                    data = res.json()
                    if data.get("ok"):
                        for update in data.get("result", []):
                            self.offset = update["update_id"] + 1
                            await self._handle_update(update)
            except Exception as e:
                print(f"[TELEGRAM] Error in poll loop: {e}")
            await asyncio.sleep(1)

    async def _handle_update(self, update: dict):
        message = update.get("message")
        if not message:
            return

        chat = message.get("chat")
        if not chat:
            return

        chat_id = chat.get("id")
        self.last_chat_id = chat_id
        
        # Persist last chat id
        try:
            os.makedirs("kernel/data", exist_ok=True)
            os.makedirs("kernel/.data", exist_ok=True)
            with open("kernel/data/last_chat_id.txt", "w") as f:
                f.write(str(chat_id))
            with open("kernel/.data/last_chat_id.txt", "w") as f:
                f.write(str(chat_id))
        except Exception:
            pass

        text = message.get("text", "").strip()
        if not text:
            return

        print(f"[TELEGRAM] Mensaje recibido de {chat_id}: {text}")

        # Command Dispatcher
        if text.startswith("/"):
            await self._handle_command(chat_id, text)
        else:
            await self._handle_natural_language(chat_id, text)

    async def _handle_command(self, chat_id: int, command: str):
        cmd_lower = command.lower()
        if cmd_lower.startswith("/start") or cmd_lower.startswith("/help"):
            msg = (
                "🤖 *¡Bienvenido al Panel de Control de Telegram para NanoAI!*\n\n"
                "Puedes comunicarte conmigo en lenguaje natural o mediante comandos para usar todas las funciones de NanoAI:\n\n"
                "*Comandos de Autopilot:*\n"
                "• `/status` - Consulta el estado de la generación autónoma de posts.\n"
                "• `/approve` - Aprueba la última campaña y publícala en el calendario.\n\n"
                "*Opciones en Lenguaje Natural:*\n"
                "• *Ver Métricas:* '¿Cómo van mis ventas/ROAS?' o 'muéstrame las métricas de Fairdraw'.\n"
                "• *Generar Copy:* 'Haz un copy para Instagram sobre el sorteo de Fairdraw'.\n"
                "• *Generar Imagen:* 'Genera una imagen publicitaria de un celular con arte cyberpunk'.\n"
                "• *Agregar Memoria:* 'Guarda esta regla de negocio: Fairdraw tiene soporte 24/7'.\n"
                "• *Conversar:* Hazme preguntas sobre tu funnel, consejos para tus copies, etc."
            )
            await self.send_notification(msg, chat_id)
        elif cmd_lower.startswith("/status"):
            from .orchestrator import autopilot_state
            status = autopilot_state.get("status", "idle")
            progress = autopilot_state.get("progress", 0)
            current_node = autopilot_state.get("current_node", "Ninguno")
            num_posts = len(autopilot_state.get("posts", []))
            
            msg = (
                f"📊 *Estado de Autopilot:*\n"
                f"• *Status:* `{status.upper()}`\n"
                f"• *Progreso:* `{progress}%`\n"
                f"• *Nodo Activo:* `{current_node}`\n"
                f"• *Posts Generados:* `{num_posts}`\n"
            )
            if status == "success" and num_posts > 0:
                msg += "\nEscribe `/approve` para confirmar y sincronizar los posts en la plataforma."
            await self.send_notification(msg, chat_id)
        elif cmd_lower.startswith("/approve"):
            from .orchestrator import autopilot_state
            status = autopilot_state.get("status", "idle")
            posts = autopilot_state.get("posts", [])
            
            if not posts and status != "success":
                await self.send_notification("❌ No hay ninguna campaña lista para aprobación en este momento. Lanza un Autopilot primero.", chat_id)
                return

            await self.send_notification("⏳ Aprobando y sincronizando campaña...", chat_id)
            try:
                ws_path = "kernel/data/workspaces.json"
                workspace_id = None
                if os.path.exists(ws_path):
                    with open(ws_path, "r", encoding="utf-8") as f:
                        ws_list = json.load(f)
                        if ws_list:
                            workspace_id = ws_list[0].get("id")
                
                if not workspace_id:
                    workspace_id = 1782228410577 # Fallback mock ID
                
                from .orchestrator import ledger
                db = ledger.get_session()
                try:
                    await self._approve_campaign_in_db(db, workspace_id, posts)
                    await self.send_notification("✅ *[Autopilot]* ¡Campaña aprobada e integrada con éxito en el calendario y workspaces!", chat_id)
                finally:
                    db.close()
            except Exception as e:
                await self.send_notification(f"❌ Error al aprobar campaña: {str(e)}", chat_id)
        else:
            await self.send_notification("❓ Comando no reconocido. Escribe `/help` para ver las opciones.", chat_id)

    async def _approve_campaign_in_db(self, db, workspace_id, posts):
        from .orchestrator import autopilot_state
        import uuid
        from datetime import datetime, timedelta
        from .vault import Project, Campaign, Asset
        
        path = "kernel/data/workspaces.json"
        workspaces = []
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                workspaces = json.load(f)
        
        ws = next((w for w in workspaces if w["id"] == workspace_id), None)
        if not ws:
            raise ValueError("Workspace not found")
            
        prod_name = posts[0]["title"].split(" Campaign")[0] if posts else "Fairdraw"
        client = next((c for c in ws.get("clients", []) if c["name"].lower() == prod_name.lower()), None)
        
        is_fairdraw = "fairdraw" in prod_name.lower()
        logo_url = "/assets/fairdraw/fairdraw_1.jpg" if is_fairdraw else "/assets/techpro/ad_01.jpg"
        color_hex = "#eab308" if is_fairdraw else "#10b981"
        
        if not client:
            client = {
                "id": int(datetime.timestamp(datetime.now()) * 1000),
                "key": prod_name.lower().replace(" ", "-") + f"-{uuid.uuid4().hex[:4]}",
                "name": prod_name,
                "industry": "Automated",
                "logo": logo_url,
                "color": color_hex,
                "secondaryColor": "#000",
                "website": "fairdrawapp.com" if is_fairdraw else "product.com",
                "monthlyBudget": 5000,
                "description": prod_name + " Core Business",
                "platforms": list(set(p["platform"] for p in posts)),
                "apiConnections": [
                    {"service": "meta", "connected": True, "accountId": "act_eco_99"},
                    {"service": "google", "connected": True, "accountId": "act_eco_99"}
                ],
                "kpiConfig": {
                    "targetRoas": 4.5,
                    "targetCpa": 40.0,
                    "maxDailySpend": 500,
                    "monthlyBudgetCap": 5000,
                    "minCtr": 1.5,
                    "maxCpm": 10,
                    "freqCap": 4,
                    "scaleRoasTrigger": 5
                },
                "metrics": {
                    "roas": 4.8,
                    "dailySpend": 150.0,
                    "cpa": 38.5,
                    "ctr": 3.1,
                    "cpm": 12.0,
                    "conversions": len(posts) * 5,
                    "revenue": len(posts) * 5 * 38.5 * 4.8,
                    "impressions": len(posts) * 5000,
                    "clicks": len(posts) * 150,
                    "weeklyChange": {"roas": 0, "cpa": 0, "ctr": 0, "spend": 0},
                    "chartData": []
                },
                "campaigns": [],
                "topAssets": [],
                "contentGrid": [],
                "copyHistory": [],
                "nextActions": [],
                "brandAssets": {"logos": [logo_url], "fonts": ["Outfit"], "colors": [color_hex]},
                "drafts": []
            }
            ws["clients"].append(client)
            
        client["contentGrid"] = posts + client["contentGrid"]
        
        with open(path, "w", encoding="utf-8") as f:
            json.dump(workspaces, f, ensure_ascii=False, indent=2)
            
        project = db.query(Project).filter(Project.name == prod_name).first()
        if project:
            for platform in set(p["platform"] for p in posts):
                camp = Campaign(
                    project_id=project.id,
                    name=f"{prod_name} Autopilot {platform.upper()}",
                    status="active",
                    platform=platform,
                    budget=500.0,
                    start_date=datetime.now(),
                    end_date=datetime.now() + timedelta(days=30)
                )
                db.add(camp)
                db.flush()
                for post in [p for p in posts if p["platform"] == platform]:
                    asset = Asset(
                        campaign_id=camp.id,
                        type="image",
                        content=post["copy"],
                        url=post["image"],
                        dna_sequence={"date": post["date"], "time": post["time"]}
                    )
                    db.add(asset)
            db.commit()
            
        # Reset autopilot state
        autopilot_state.update({
            "status": "idle",
            "progress": 0,
            "current_node": "",
            "logs": [],
            "posts": [],
            "strategy": None
        })

    async def _handle_natural_language(self, chat_id: int, text: str):
        # We classify user message intent using Gemini to trigger the correct NanoAI command routing
        prompt = (
            f"Determina la intención de este mensaje de usuario dentro del panel de control de NanoAI.\n"
            f"User message: \"{text}\"\n\n"
            f"Clasifica en una de estas acciones:\n"
            f"- 'get_metrics': El usuario quiere consultar las métricas comerciales (ej: ROAS, CPA, conversions, metrics).\n"
            f"- 'generate_copy': El usuario quiere redactar un post, copy, texto publicitario o anuncios (ej: haz un copy, escribe un anuncio, caption).\n"
            f"- 'generate_image': El usuario quiere crear una imagen, arte o creativo visual (ej: genera una imagen, dibuja, crea una foto).\n"
            f"- 'autopilot_start': El usuario quiere activar o iniciar el Autopilot de posts/redes sociales por X días (ej: pon autopilot por un mes, publica 2 posts diarios).\n"
            f"- 'add_memory': El usuario quiere guardar o inyectar un hecho, manual, regla o KB en la memoria (ej: guarda que el precio es 10, agrega esta regla de marca).\n"
            f"- 'chat_assistant': Cualquier otra conversación, pregunta general sobre estrategias de marketing, o consejos.\n\n"
            f"Devuelve un JSON estructurado según este esquema:\n"
            f"{{\n"
            f"  \"action\": \"get_metrics\" | \"generate_copy\" | \"generate_image\" | \"autopilot_start\" | \"add_memory\" | \"chat_assistant\",\n"
            f"  \"parameters\": {{\n"
            f"     // Si es autopilot_start: productName (ej: 'Fairdraw'), durationDays, postsPerDay, instructions\n"
            f"     // Si es generate_copy: platform (ej: 'Meta', 'Instagram'), headline, objective, industry\n"
            f"     // Si es generate_image: prompt\n"
            f"     // Si es add_memory: content, tag ('regla', 'kb', 'manual')\n"
            f"  }}\n"
            f"}}"
        )

        try:
            schema = {
                "type": "OBJECT",
                "properties": {
                    "action": {"type": "STRING"},
                    "parameters": {
                        "type": "OBJECT",
                        "properties": {
                            "productName": {"type": "STRING"},
                            "postsPerDay": {"type": "INTEGER"},
                            "durationDays": {"type": "INTEGER"},
                            "instructions": {"type": "STRING"},
                            "platform": {"type": "STRING"},
                            "headline": {"type": "STRING"},
                            "objective": {"type": "STRING"},
                            "industry": {"type": "STRING"},
                            "prompt": {"type": "STRING"},
                            "content": {"type": "STRING"},
                            "tag": {"type": "STRING"}
                        }
                    }
                },
                "required": ["action", "parameters"]
            }
            parsed = await bridge.generate_json(prompt, schema)
            action = parsed.get("action", "chat_assistant")
            params = parsed.get("parameters", {})

            if action == "get_metrics":
                await self._execute_get_metrics(chat_id)
            elif action == "generate_copy":
                await self._execute_generate_copy(chat_id, params)
            elif action == "generate_image":
                await self._execute_generate_image(chat_id, params)
            elif action == "add_memory":
                await self._execute_add_memory(chat_id, params)
            elif action == "autopilot_start":
                await self._execute_autopilot_start(chat_id, params)
            else:
                await self._execute_chat_assistant(chat_id, text)

        except Exception as e:
            print(f"[TELEGRAM] NL Dispatch failed: {e}")
            await self._execute_chat_assistant(chat_id, text)

    async def _execute_get_metrics(self, chat_id: int):
        # Fetch active client metrics
        try:
            ws_path = "kernel/data/workspaces.json"
            client = None
            if os.path.exists(ws_path):
                with open(ws_path, "r", encoding="utf-8") as f:
                    ws_list = json.load(f)
                    if ws_list and ws_list[0].get("clients"):
                        # Priority to Fairdraw, else first client
                        clients = ws_list[0]["clients"]
                        client = next((c for c in clients if "fairdraw" in c["name"].lower()), clients[0])

            if not client:
                await self.send_notification("📊 *Métricas de NanoAI (Demo):*\n\n• *ROAS:* 4.5x\n• *Gasto Diario:* $100.0\n• *CPA:* $35.0\n• *CTR:* 2.5%", chat_id)
                return

            m = client.get("metrics", {})
            msg = (
                f"📊 *Métricas en Vivo — {client['name']}*:\n\n"
                f"• *ROAS Actual:* `{m.get('roas', 0.0)}x` (Objetivo: {client.get('kpiConfig', {}).get('targetRoas', 4.5)}x)\n"
                f"• *Gasto Diario:* `${m.get('dailySpend', 0.0)}` (Presupuesto: ${client.get('monthlyBudget', 5000)}/mes)\n"
                f"• *CPA Promedio:* `${m.get('cpa', 0.0)}` (Máximo: ${client.get('kpiConfig', {}).get('targetCpa', 40.0)})\n"
                f"• *Tasa de Click (CTR):* `{m.get('ctr', 0.0)}%` (Mínimo: {client.get('kpiConfig', {}).get('minCtr', 1.5)}%)\n"
                f"• *Conversiones:* `{m.get('conversions', 0)}` unidades\n"
                f"• *Ingresos:* `${m.get('revenue', 0.0):,.2f}`"
            )
            await self.send_notification(msg, chat_id)
        except Exception as e:
            await self.send_notification(f"❌ Error al consultar métricas: {e}", chat_id)

    async def _execute_generate_copy(self, chat_id: int, params: dict):
        await self.send_notification("✍️ Redactando copy publicitario con CopywriterAgent...", chat_id)
        try:
            from .agents.copywriter_agent import copywriter_agent
            platform = params.get("platform", "Instagram")
            headline = params.get("headline", "Consigue los mejores resultados.")
            industry = params.get("industry", "E-commerce")
            
            copy_data = await copywriter_agent.generate_copy(
                industry=industry,
                platform=platform,
                headline=headline,
                use_ai=True,
                gemini_bridge=bridge
            )
            
            copy_text = copy_data.get("primary_copy", "")
            title = copy_data.get("headline", headline)
            
            msg = (
                f"✨ *Copy Generado por CopywriterAgent*:\n\n"
                f"*Plataforma:* {platform}\n"
                f"*Titular:* {title}\n\n"
                f"*Texto Principal:*\n{copy_text}"
            )
            await self.send_notification(msg, chat_id)
        except Exception as e:
            await self.send_notification(f"❌ Error al generar copy: {e}", chat_id)

    async def _execute_generate_image(self, chat_id: int, params: dict):
        prompt = params.get("prompt", "A creative modern advertising graphic")
        await self.send_notification(f"🎨 Generando imagen con Imagen 4.0 para: \"{prompt}\"...", chat_id)
        try:
            from google.genai import types as gai_types
            full_img_prompt = f"Subject: {prompt}\n\nStyle: professional advertising image\n\nCRITICAL: NO text, NO typography, NO logos."
            img_config = gai_types.GenerateImagesConfig(
                number_of_images=1,
                aspect_ratio="1:1",
                safety_filter_level="BLOCK_LOW_AND_ABOVE",
                person_generation="ALLOW_ADULT",
            )
            
            img_response = await asyncio.to_thread(
                bridge.client.models.generate_images,
                model="imagen-4.0-generate-001",
                prompt=full_img_prompt,
                config=img_config,
            )
            
            if img_response.generated_images:
                img_bytes = img_response.generated_images[0].image.image_bytes
                
                # Write to temp file
                with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as f:
                    f.write(img_bytes)
                    temp_path = f.name
                
                # Send photo
                await self.send_photo(temp_path, f"🎨 *Imagen autogenerada por Imagen 4.0*:\n_{prompt}_", chat_id)
                # Cleanup
                try:
                    os.remove(temp_path)
                except Exception:
                    pass
            else:
                await self.send_notification("❌ No se pudo generar la imagen (el modelo no retornó bytes).", chat_id)
        except Exception as e:
            await self.send_notification(f"❌ Error de Imagen 4.0: {e}", chat_id)

    async def _execute_add_memory(self, chat_id: int, params: dict):
        content = params.get("content", "")
        tag = params.get("tag", "regla")
        if not content:
            await self.send_notification("❌ El contenido de la memoria no puede estar vacío.", chat_id)
            return

        try:
            # We add to default project or matching client
            from .orchestrator import get_project_by_key_or_name, ledger
            from .memory_engine import memory_engine
            
            db = ledger.get_session()
            try:
                # Default project is first project
                project = get_project_by_key_or_name(db, "Fairdraw")
                
                entry_id = memory_engine.add(
                    session_id=str(uuid.uuid4()),
                    role="system",
                    content=content,
                    project_id=project.id,
                    tags=[tag],
                    importance=0.8
                )
                
                msg = (
                    f"🧠 *Memoria Inyectada con Éxito (SQLite)*:\n\n"
                    f"• *Proyecto:* `{project.name}` (ID: {project.id})\n"
                    f"• *Contenido:* _{content}_\n"
                    f"• *Tag:* `{tag}`\n"
                    f"• *ID Registro:* `{entry_id}`"
                )
                await self.send_notification(msg, chat_id)
            finally:
                db.close()
        except Exception as e:
            await self.send_notification(f"❌ Error al registrar memoria: {e}", chat_id)

    async def _execute_autopilot_start(self, chat_id: int, params: dict):
        prod_name = params.get("productName", "Fairdraw")
        posts_per_day = params.get("postsPerDay", 2)
        duration_days = params.get("durationDays", 7)
        instructions = params.get("instructions", "Autopilot Campaign")

        msg = (
            f"🚀 *Iniciando Autopilot de NanoAI*:\n"
            f"• *Marca/Producto:* `{prod_name}`\n"
            f"• *Frecuencia:* `{posts_per_day} posts/día`\n"
            f"• *Duración:* `{duration_days} días`\n"
            f"• *Enfoque:* _{instructions}_\n\n"
            f"⏳ Orquestando agentes Scout, Architect, Creative, Vision y Publisher en segundo plano..."
        )
        await self.send_notification(msg, chat_id)

        try:
            from .orchestrator import AutopilotStartRequest, run_autopilot_pipeline
            req = AutopilotStartRequest(
                product_name=prod_name,
                product_description=instructions,
                instructions=instructions,
                duration_days=duration_days,
                posts_per_day=posts_per_day,
                platforms=["instagram", "meta"]
            )
            asyncio.create_task(run_autopilot_pipeline(req))
        except Exception as e:
            await self.send_notification(f"❌ Error al iniciar Autopilot: {e}", chat_id)

    async def _execute_chat_assistant(self, chat_id: int, text: str):
        # Standard Sovereign chat assistant response
        try:
            from .orchestrator import ledger
            db = ledger.get_session()
            try:
                # Mock context for assistant chat
                from .orchestrator import assistant_chat
                data = {
                    "message": text,
                    "project_id": 1,
                    "history": [],
                    "kpi_context": {"roas": 4.8, "daily_spend": 150, "cpa": 38.5, "ctr": 3.1},
                    "alerts": [],
                    "main_objective": "SALES"
                }
                res = await assistant_chat(data, db=db)
                await self.send_notification(res.get("response", "Sin respuesta."), chat_id)
            finally:
                db.close()
        except Exception as e:
            print(f"[TELEGRAM] Chat assistant error: {e}")
            # Gemini direct text fallback
            try:
                prompt = f"Eres Sovereign, estratega de marketing de NanoAI. Responde de forma táctica al usuario:\n\nUser: {text}"
                res_text = await bridge.generate_text(prompt)
                await self.send_notification(res_text, chat_id)
            except Exception:
                await self.send_notification("🤖 Conexión establecida. Estoy listo para ayudarte.", chat_id)

telegram_bot = TelegramBot()
