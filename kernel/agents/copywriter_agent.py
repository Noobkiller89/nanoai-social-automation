import datetime
import random
from typing import Dict, Any, Optional

class CopywriterAgent:
    """
    Sovereign Copywriter Agent.
    Generates high-impact ad copy tailored by platform, tone, and audience.
    Can use Gemini AI or fall back to high-fidelity simulation.
    """

    PLATFORM_SPECS = {
        "Meta": {"max_chars": 125, "tone": "conversational", "emoji": True, "cta_style": "direct"},
        "Instagram": {"max_chars": 150, "tone": "aspirational", "emoji": True, "cta_style": "lifestyle"},
        "LinkedIn": {"max_chars": 150, "tone": "professional", "emoji": False, "cta_style": "value-driven"},
        "Google": {"max_chars": 90, "tone": "direct", "emoji": False, "cta_style": "benefit-first"},
        "TikTok": {"max_chars": 80, "tone": "casual", "emoji": True, "cta_style": "curiosity-hook"},
    }

    COPY_TEMPLATES = {
        "E-commerce": {
            "Meta": [
                "¿Lista para reinventar tu armario? 👗 {headline} — Envío gratis en pedidos +$50.",
                "Edición limitada disponible ahora. {headline} ✨ Solo quedan {stock} unidades.",
                "El estilo que buscabas, al precio que mereces. {headline} — Descuento 20% hoy.",
            ],
            "Instagram": [
                "Cuando la moda se convierte en filosofía. 🌿 {headline} #SustainableFashion #EcoLux",
                "De diseño orgánico, durabilidad infinita. {headline} 🍃 Descúbrelo en nuestra tienda.",
                "Tu siguiente look favorito te espera. ✨ {headline} Desliza para ver más.",
            ],
        },
        "SaaS": {
            "LinkedIn": [
                "{headline}. Reducimos tu tiempo de operación en un 40% en 30 días. Sin riesgos.",
                "Las empresas líderes ya lo usan. {headline} — Demo gratuita disponible.",
                "ROI comprobado: +320% en eficiencia. {headline} Agenda una llamada hoy.",
            ],
            "Google": [
                "{headline} | Prueba gratis 14 días",
                "Automatiza todo con IA | {headline} | Sin tarjeta de crédito",
                "{headline} | Integra con +200 herramientas",
            ],
            "Meta": [
                "¿Gastando demasiado tiempo en procesos manuales? 🔧 {headline} — Automatiza ahora.",
                "Tu equipo merece mejores herramientas. 💡 {headline} Prueba gratis por 14 días.",
            ],
        },
        "Restauración": {
            "Instagram": [
                "Porque comer bien es vivir bien. 🍽️ {headline} Reserva tu mesa: link en bio.",
                "Sabores que cuentan historias. 🌿 {headline} Abierto de mar a dom.",
                "La experiencia que mereces esta semana. 🍷 {headline} Solo {seats} mesas disponibles.",
            ],
            "Meta": [
                "¿Buscas un plan perfecto este fin de semana? 🍽️ {headline} Reserva ahora.",
                "Cuando la calidad no tiene precio pero sí menú. {headline} 🌟 Ver carta completa.",
            ],
        }
    }

    async def generate_copy(
        self,
        industry: str,
        platform: str,
        headline: str,
        use_ai: bool = False,
        gemini_bridge=None
    ) -> Dict[str, Any]:
        """
        Generates ad copy for the given industry and platform.
        Tries Gemini AI first if available, falls back to template engine.
        """
        spec = self.PLATFORM_SPECS.get(platform, self.PLATFORM_SPECS["Meta"])

        if use_ai and gemini_bridge:
            try:
                prompt = f"""
You are a world-class marketing copywriter. Generate ad copy for:
- Industry: {industry}
- Platform: {platform} (max {spec['max_chars']} chars)
- Tone: {spec['tone']}
- Key message: {headline}

Return a JSON with:
- primary_copy: the main ad copy (conversational, high-impact)
- secondary_copy: a variation with different angle
- cta: the call to action button text
- hook: first 5 words that stop the scroll
- psychological_trigger: which trigger this uses (scarcity/social_proof/curiosity/authority)
"""
                schema = {
                    "type": "OBJECT",
                    "properties": {
                        "primary_copy": {"type": "STRING"},
                        "secondary_copy": {"type": "STRING"},
                        "cta": {"type": "STRING"},
                        "hook": {"type": "STRING"},
                        "psychological_trigger": {"type": "STRING"},
                    }
                }
                result = await gemini_bridge.generate_json(prompt, schema)
                result["platform"] = platform
                result["industry"] = industry
                result["generated_by"] = "Gemini 2.0"
                result["char_limit"] = spec["max_chars"]
                return result
            except Exception as e:
                pass  # fallback to templates

        # Template-based fallback
        templates = self.COPY_TEMPLATES.get(industry, {}).get(platform, [
            f"🚀 {headline} — Descúbrelo ahora.",
            f"{headline} | La diferencia que importa.",
        ])

        primary = random.choice(templates).format(
            headline=headline,
            stock=random.randint(5, 20),
            seats=random.randint(2, 8)
        )

        return {
            "primary_copy": primary,
            "secondary_copy": templates[0].format(
                headline=headline, stock=12, seats=5
            ) if len(templates) > 0 else primary,
            "cta": self._generate_cta(platform, industry),
            "hook": " ".join(primary.split()[:5]),
            "psychological_trigger": random.choice(["scarcity", "social_proof", "curiosity", "authority", "emotion"]),
            "platform": platform,
            "industry": industry,
            "generated_by": "CopywriterAgent V10",
            "char_limit": spec["max_chars"],
        }

    def _generate_cta(self, platform: str, industry: str) -> str:
        ctas = {
            "SaaS": ["Prueba Gratis", "Ver Demo", "Agendar Llamada", "Empezar Ahora"],
            "E-commerce": ["Comprar Ahora", "Ver Colección", "Quiero Esto", "Descubrir"],
            "Restauración": ["Reservar Mesa", "Ver Menú", "Pedir Online", "Ver Horarios"],
        }
        platform_ctas = {
            "LinkedIn": ["Conectar", "Descargar Guía", "Ver Caso de Éxito"],
            "TikTok": ["Síguenos", "Ver Más", "Link en Bio"],
        }
        options = ctas.get(industry, ["Descubrir Más", "Ver Ahora", "Empezar"])
        options += platform_ctas.get(platform, [])
        return random.choice(options)

    def critique_copy(self, copy: str, platform: str) -> Dict[str, Any]:
        """Analyzes existing copy and gives a score with improvements."""
        spec = self.PLATFORM_SPECS.get(platform, {})
        char_count = len(copy)
        max_chars = spec.get("max_chars", 150)

        score = 100
        issues = []
        suggestions = []

        if char_count > max_chars:
            score -= 20
            issues.append(f"Too long: {char_count}/{max_chars} chars")
            suggestions.append("Reduce to key message only.")

        if "!" not in copy and platform in ["Instagram", "Meta", "TikTok"]:
            score -= 10
            issues.append("Missing urgency signal")
            suggestions.append("Add a clear urgency marker or emoji.")

        has_cta_words = any(w in copy.lower() for w in ["ahora", "hoy", "descubre", "gratis", "reserva"])
        if not has_cta_words:
            score -= 15
            issues.append("No clear call to action detected")
            suggestions.append("Add a direct action word (Comprar, Reservar, Descubrir).")

        return {
            "copy_score": max(score, 0),
            "char_count": char_count,
            "char_limit": max_chars,
            "issues": issues,
            "suggestions": suggestions,
            "grade": "A" if score >= 85 else "B" if score >= 70 else "C"
        }


copywriter_agent = CopywriterAgent()
