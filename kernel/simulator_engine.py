import random
import datetime
from typing import Dict, List, Any

class HighFidelitySimulator:
    """
    Simulates real API responses (JSON) for Meta and Google Ads.
    Maintains 3 distinct 'Simulated Clients' with unique data patterns.
    """
    
    CLIENTS = {
        "CLI-001": {
            "name": "EcoStyle Fashion",
            "industry": "E-commerce",
            "meta_posts_count": 12,
            "pattern": "seasonal_spike",
            "monthly_budget": 8500,
            "assets": [
                {"text": "Revoluciona tu estilo con la nueva colección EcoV10. #SustainableFashion", "image": "/assets/ecostyle/ad_01.jpg", "format": "Image", "platform": "Meta"},
                {"text": "Lana orgánica y seda reciclada. Lujo consciente y sostenible.", "image": "/assets/ecostyle/ad_02.jpg", "format": "Video", "platform": "Meta"},
                {"text": "La moda del futuro es circular. Únete al movimiento verde.", "image": "/assets/ecostyle/ad_03.jpg", "format": "Carousel", "platform": "Instagram"},
                {"text": "Colores tierra para una conexión profunda con la naturaleza.", "image": "/assets/ecostyle/ad_04.jpg", "format": "Story", "platform": "Instagram"},
            ]
        },
        "CLI-002": {
            "name": "TechPro Solutions",
            "industry": "SaaS",
            "meta_posts_count": 8,
            "pattern": "steady_growth",
            "monthly_budget": 15000,
            "assets": [
                {"text": "Escalabilidad sin límites. El futuro del SaaS ya está aquí.", "image": "/assets/techpro/ad_01.jpg", "format": "Image", "platform": "LinkedIn"},
                {"text": "Infraestructura cuántica para empresas que no se detienen.", "image": "/assets/techpro/ad_02.jpg", "format": "Video", "platform": "Google"},
                {"text": "Ciberseguridad de grado soberano. Blindaje V10 para tu negocio.", "image": "/assets/techpro/ad_03.jpg", "format": "Image", "platform": "Meta"},
                {"text": "Automatización inteligente. Libera el potencial de tu equipo con IA.", "image": "/assets/techpro/ad_04.jpg", "format": "Carousel", "platform": "LinkedIn"},
            ]
        },
        "CLI-003": {
            "name": "Gourmet Garden",
            "industry": "Restauración",
            "meta_posts_count": 25,
            "pattern": "volatile",
            "monthly_budget": 4200,
            "assets": [
                {"text": "Sabor artesanal en cada bocado. Reserva hoy tu mesa.", "image": "/assets/gourmet/ad_01.jpg", "format": "Story", "platform": "Instagram"},
                {"text": "De la granja a tu mesa. Ingredientes 100% locales y de temporada.", "image": "/assets/gourmet/ad_02.jpg", "format": "Image", "platform": "Meta"},
                {"text": "Noches de maridaje y música en vivo. Una experiencia sensorial total.", "image": "/assets/gourmet/ad_03.jpg", "format": "Video", "platform": "Instagram"},
                {"text": "El secreto está en la brasa. Grill maestro cada viernes.", "image": "/assets/gourmet/ad_04.jpg", "format": "Carousel", "platform": "Meta"},
            ]
        }
    }

    def get_client_id(self, project_id: int) -> str:
        ids = list(self.CLIENTS.keys())
        return ids[project_id % len(ids)]

    def simulate_meta_insights(self, post_id: str, client_pattern: str) -> Dict[str, Any]:
        """
        Returns a high-fidelity Meta Graph API insights JSON based on client pattern.
        """
        roas_multiplier = 1.0
        if client_pattern == "seasonal_spike":
            roas_multiplier = 1.5
        elif client_pattern == "volatile":
            roas_multiplier = random.uniform(0.5, 2.0)

        return {
            "data": [
                {
                    "name": "impressions",
                    "period": "lifetime",
                    "values": [{"value": random.randint(5000, 100000)}],
                    "id": f"{post_id}/insights/impressions/lifetime"
                },
                {
                    "name": "engagement",
                    "period": "lifetime",
                    "values": [{"value": random.randint(200, 5000)}],
                    "id": f"{post_id}/insights/engagement/lifetime"
                },
                {
                    "name": "reach",
                    "period": "lifetime",
                    "values": [{"value": random.randint(4000, 80000)}],
                    "id": f"{post_id}/insights/reach/lifetime"
                },
                {
                    "name": "spend",
                    "period": "lifetime",
                    "values": [{"value": round(random.uniform(100, 2000), 2)}],
                    "id": f"{post_id}/insights/spend/lifetime"
                },
                {
                    "name": "roas",
                    "period": "lifetime",
                    "values": [{"value": round(random.uniform(2.0, 6.0) * roas_multiplier, 2)}],
                    "id": f"{post_id}/insights/roas/lifetime"
                }
            ]
        }

    def get_simulated_assets(self, project_id: int) -> List[Dict[str, Any]]:
        client_id = self.get_client_id(project_id)
        client = self.CLIENTS[client_id]
        results = []
        for i in range(8):  # Consistent 8 assets for the grid
            post_id = f"post_{project_id}_{i}"
            asset_template = client["assets"][i % len(client["assets"])]
            results.append({
                "id": post_id,
                "message": asset_template["text"],
                "full_picture": asset_template["image"],
                "created_time": (datetime.datetime.now() - datetime.timedelta(days=random.randint(0, 30))).isoformat(),
                "insights": self.simulate_meta_insights(post_id, client["pattern"])
            })
        return results

    def simulate_time_series_metrics(self, project_id: int, days: int = 7) -> List[Dict[str, Any]]:
        client_id = self.get_client_id(project_id)
        client = self.CLIENTS[client_id]
        data = []
        base_date = datetime.datetime.now()
        for i in range(days):
            date = (base_date - datetime.timedelta(days=i)).strftime("%Y-%m-%d")
            
            # Pattern logic
            base_spend = 200
            if client["pattern"] == "steady_growth":
                base_spend = 200 + (days - i) * 20
            elif client["pattern"] == "volatile":
                base_spend = random.randint(50, 600)

            data.append({
                "date": date,
                "spend": round(float(base_spend + random.uniform(-20, 20)), 2),
                "revenue": round(float(base_spend * random.uniform(3.0, 5.0)), 2),
                "conversions": random.randint(5, 50),
                "clicks": random.randint(200, 2000)
            })
        return sorted(data, key=lambda x: x["date"])

    def simulate_google_ads_report(self, project_id: int) -> Dict[str, Any]:
        client_id = self.get_client_id(project_id)
        return {
            "results": [
                {
                    "campaign": {
                        "resourceName": f"customers/{client_id}/campaigns/101",
                        "name": f"V10_{self.CLIENTS[client_id]['industry'].upper()}_SEARCH",
                        "status": "ENABLED"
                    },
                    "metrics": {
                        "clicks": random.randint(1000, 10000),
                        "impressions": random.randint(10000, 500000),
                        "costMicros": random.randint(500, 5000) * 1000000,
                        "conversions": random.randint(50, 1000)
                    }
                }
            ]
        }

simulator = HighFidelitySimulator()
