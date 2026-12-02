from typing import List, Optional, Dict, Any
from ..cloud_bridge import bridge
from ..vault import DNALedger, Campaign, Asset, Metric
from .dna_protocol import DNAPacket, DNASequenceB, DNASequenceC, DNASequenceD
import json
import uuid
from datetime import datetime

class BaseAgent:
    def __init__(self, db_session):
        self.db = db_session
        self.bridge = bridge

class ScoutAgent(BaseAgent):
    """
    NODO-SCOUT (Signal Intelligence).
    Monitors real API metrics and identifies opportunities or risks.
    """
    async def scan_and_brief(self, project_id: int):
        # ... (previous code)
        pass

    async def analyze_and_adapt(self, packet: DNAPacket, metrics: List[Metric]):
        """
        Closed-loop feedback: Analyzes metrics and mutates the DNA if performance is low.
        """
        if not metrics:
            return packet

        avg_roas = sum(m.roas for m in metrics) / len(metrics) if metrics else 0
        
        if avg_roas < 3.0: # Performance Threshold
            packet.status = "MUTATING"
            packet.current_node = "ARCHITECT"
            packet.metadata["feedback"] = f"CRITICAL: Low ROAS detected ({avg_roas}x). Optimize psychological triggers and target segments."
            packet.metadata["mutation_count"] = packet.metadata.get("mutation_count", 0) + 1
            print(f"[SCOUT] Performance gap detected. Mutating DNA for Project {packet.project_id}")
        else:
            packet.status = "STABLE"
            print(f"[SCOUT] Performance optimal ({avg_roas}x). Maintaining DNA.")
            
        return packet

class ArchitectAgent(BaseAgent):
    """
    NODO-MARKETING-EXPERTO.
    Processes DNA-A (Briefing) -> DNA-B (Strategy).
    """
    async def evolve(self, packet: DNAPacket):
        schema = {
            "type": "OBJECT",
            "properties": {
                "campaign_name": {"type": "STRING"},
                "strategic_rationale": {"type": "STRING"},
                "target_segments": {"type": "ARRAY", "items": {"type": "STRING"}},
                "primary_platforms": {"type": "ARRAY", "items": {"type": "STRING"}},
                "psychological_trigger": {"type": "STRING"},
                "central_theme": {"type": "STRING"}
            },
            "required": ["campaign_name", "strategic_rationale", "target_segments", "primary_platforms", "psychological_trigger", "central_theme"]
        }
        
        extra_context = f"\nFEEDBACK FROM PREVIOUS CYCLE: {packet.metadata.get('feedback')}" if packet.status == "MUTATING" else ""
        prompt = f"Develop a comprehensive marketing strategy based on this briefing: {packet.briefing.json()}{extra_context}"
        
        result = await self.bridge.generate_json(prompt, schema)
        
        packet.strategy = DNASequenceB(**result)
        packet.advance("CREATIVE")
        packet.status = "EVOLVED"
        return packet

class CreativeAgent(BaseAgent):
    """
    NODO-DIRECTOR-CREATIVO.
    Processes DNA-B (Strategy) -> DNA-C (Production Brief).
    """
    async def evolve(self, packet: DNAPacket):
        if not packet.strategy:
            raise ValueError("Invalid DNA: Missing Strategy Sequence")
            
        schema = {
            "type": "OBJECT",
            "properties": {
                "visual_direction": {"type": "STRING"},
                "copy_variants": {"type": "ARRAY", "items": {"type": "STRING"}},
                "image_prompts": {"type": "ARRAY", "items": {"type": "STRING"}},
                "suggested_hashtags": {"type": "ARRAY", "items": {"type": "STRING"}}
            },
            "required": ["visual_direction", "copy_variants", "image_prompts"]
        }
        prompt = f"Create a production brief based on this strategy: {packet.strategy.json()}"
        result = await self.bridge.generate_json(prompt, schema)
        
        packet.production = DNASequenceC(**result)
        packet.advance("VISION")
        return packet

class VisionAgent(BaseAgent):
    """
    NODO-GENERADOR-CREATIVO (Vision Node).
    Processes DNA-C (Brief) -> DNA-D (Assets).
    """
    async def evolve(self, packet: DNAPacket):
        if not packet.production:
            raise ValueError("Invalid DNA: Missing Production Brief")
            
        # 1. Generate Asset Metadata (In V10 we simulate high-fidelity URLs)
        # 2. In a real run, this calls Gemini Image Gen
        assets = []
        for i, prompt in enumerate(packet.production.image_prompts[:2]):
            assets.append({
                "type": "image",
                "url": f"https://api.sovereign.os/v10/assets/simulated_{packet.session_id}_{i}.jpg",
                "content": packet.production.copy_variants[i] if i < len(packet.production.copy_variants) else prompt
            })
            
        packet.execution = DNASequenceD(published_assets=assets)
        packet.advance("PUBLISHER")
        return packet

class PublicadorAgent(BaseAgent):
    """
    NODO-PUBLICADOR.
    Executes the final handshake.
    """
    async def evolve(self, packet: DNAPacket):
        if not packet.execution:
            raise ValueError("Invalid DNA: Missing Execution Data")
            
        # 1. Handshake with Platforms (Simulation for now)
        packet.status = "COMPLETED"
        packet.metadata["deployment_time"] = str(datetime.now())
        return packet
