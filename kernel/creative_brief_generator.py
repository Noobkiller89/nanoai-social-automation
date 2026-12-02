import datetime
import json
from typing import Dict, Any, List, Optional

class CreativeArtDirector:
    """
    V10 Pro: AI assistant that generates creative briefs based on performance.
    It specializes in analyzing what worked and suggesting how to reiterate.
    """
    
    @staticmethod
    def generate_brief(ad_data: Dict[str, Any], reason: str) -> str:
        """
        Generates a structured prompt for image/video generators (Veo, Midjourney, etc.)
        """
        headline = ad_data.get("headline", "Sin Título")
        body = ad_data.get("primary_text", "Sin Texto")
        platform = ad_data.get("platform", "meta")
        
        brief = f"""
[IA Creative Director V10]
ANÁLISIS DE ORIGEN:
- Anuncio: "{headline}"
- Problema detectado: {reason}

PROPUESTA DE MEJORA (Iteración Ganadora):
1. ÁNGULO CREATIVO: Cambiar el gancho inicial por uno de "Resolución Directa".
2. ESTILO VISUAL: Cinematic, high-contrast, product focus.
3. PROMPT PARA GENERADOR (Veo/Luma/MJ):
   "High-quality marketing video/image for {platform}, {headline} theme. 
   Hyper-realistic, soft studio lighting, 4k. Focus on emotional relief after using the product. 
   Minimalist aesthetic, no text overlays."

ACCIÓN RECOMENDADA:
- Pausar el actual y lanzar esta variación en las próximas 24h.
"""
        return brief.strip()

    @staticmethod
    def analyze_winner(ad_metrics: Dict[str, Any]) -> str:
        """
        Generates a 'Winner Brief' to scale success.
        """
        roas = ad_metrics.get("roas", 0)
        return f"WASH & REPEAT: El ROAS de {roas}x es excelente. Generar 3 variaciones manteniendo el fondo pero cambiando el CTA."

creative_director = CreativeArtDirector()
