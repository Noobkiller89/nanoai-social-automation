from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

class DNASequenceA(BaseModel):
    """Briefing Sequence"""
    mission_id: str
    company_name: str
    industry: str
    mission_statement: str
    target_audience: Optional[str] = None
    tone: str

class DNASequenceB(BaseModel):
    """Strategic Sequence"""
    campaign_name: str
    strategic_rationale: str
    target_segments: List[str]
    primary_platforms: List[str]
    psychological_trigger: str
    central_theme: str

class DNASequenceC(BaseModel):
    """Production Sequence"""
    visual_direction: str
    copy_variants: List[str]
    image_prompts: List[str]
    suggested_hashtags: List[str] = []

class DNASequenceD(BaseModel):
    """Execution Sequence"""
    published_assets: List[Dict[str, Any]] = []
    platform_ids: Dict[str, str] = {}
    timestamp: datetime = Field(default_factory=datetime.now)

class DNAPacket(BaseModel):
    """The Unified Sovereign Handshake Object"""
    version: str = "10.0"
    session_id: str
    project_id: int
    current_node: str = "ARCHITECT"
    status: str = "PENDING"
    
    # Sequences
    briefing: DNASequenceA
    strategy: Optional[DNASequenceB] = None
    production: Optional[DNASequenceC] = None
    execution: Optional[DNASequenceD] = None
    
    metadata: Dict[str, Any] = {}

    def advance(self, next_node: str):
        self.current_node = next_node
        self.metadata["last_updated"] = str(datetime.now())
