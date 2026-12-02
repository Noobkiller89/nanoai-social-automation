# 🔌 NanoAI - Catálogo de APIs y Recursos de Inyección

Este documento detalla los puntos de enlace (endpoints) y las credenciales de simulación para cada perfil de industria en NanoAI.

## 🛠️ 1. Endpoints del Kernel (Backend)

El Kernel corre por defecto en `http://localhost:2001`.

| Endpoint | Método | Descripción |
| :--- | :--- | :--- |
| `/api/health` | GET | Verifica si el Kernel está online (Sovereign OS Status). |
| `/api/workspaces` | GET | Recupera todos los Workspaces y Clientes desde la persistencia del Kernel. |
| `/api/workspaces` | POST | Guarda la configuración de Workspaces (Habilita persistencia multi-navegador). |
| `/api/client/sync` | POST | Motor de sincronización. Inyecta datos demo o llama a APIs reales. |
| `/api/mission/initialize` | POST | Inicializa el ADN de una nueva marca o agencia. |
| `/api/campaigns/publish` | POST | Simula la publicación de una campaña en las redes seleccionadas. |

---

## 🔑 2. Credenciales de Inyección (Demo Tokens)

Usa estos tokens en la sección de **Cuentas** para poblar el Dashboard con datos específicos de cada sector.

### **A. Tech & SaaS (TechPro)**
- **Token:** `DEMO_TOKEN_TECH` o simplemente `DEMO_TOKEN`
- **Enfoque:** ROAS alto, CPA escalable, imágenes de software y dashboards.
- **Plataformas:** Meta, Google, TikTok.

### **B. Moda & Eco-Streaming (EcoStyle)**
- **Token:** `DEMO_TOKEN_FASHION`
- **Enfoque:** Enfoque en Branding y Ventas, imágenes de modelos y ropa.
- **Plataformas:** Meta (Facebook/Instagram), TikTok.

### **C. Inmobiliaria de Lujo (LuxeHomes)**
- **Token:** `DEMO_TOKEN_REALESTATE`
- **Enfoque:** **Lead Generation**. CPA por lead calificado, imágenes de interiores premium.
- **Plataformas:** Google Ads, Meta.

### **D. Belleza & Skincare (Glow)**
- **Token:** `DEMO_TOKEN_BEAUTY`
- **Enfoque:** Retorno visual, UGC (User Generated Content) en TikTok, imágenes de productos estéticos.
- **Plataformas:** TikTok, Instagram.

### **E. Fitness & Suplementos (FitCore)**
- **Token:** `DEMO_TOKEN_FITNESS`
- **Enfoque:** Suscripciones y compras recurrentes.
- **Plataformas:** YouTube, Instagram.

---

## 📡 3. Integraciones Reales (Próximamente)

El sistema está preparado para recibir Webhooks de:
- **Meta Graph API v19.0**
- **Google Ads API v16**
- **TikTok Marketing API v1.3**

---
*Para soporte técnico sobre el Kernel, contactar con el equipo de Arquitectura Sovereign.*
