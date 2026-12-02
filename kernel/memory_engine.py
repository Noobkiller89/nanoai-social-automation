"""
NanoAI Memory Engine
─────────────────────────────────────────────────────────────────
Persists AI conversation context, session history, and per-project
memory to SQLite so the AI never loses context between restarts.
"""
import json
import datetime
import hashlib
from typing import Optional, List, Dict, Any
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, JSON, func
from sqlalchemy.ext.declarative import declarative_base
from .vault import Base, DNALedger

# ─── SQLAlchemy models ────────────────────────────────────────────────────────

class MemoryEntry(Base):
    """One atomic unit of AI memory — a message, event, or insight."""
    __tablename__ = "memory_entries"
    id          = Column(Integer, primary_key=True)
    session_id  = Column(String(255), nullable=False, index=True)
    project_id  = Column(Integer, nullable=True, index=True)
    role        = Column(String(50))   # 'user' | 'assistant' | 'system' | 'event'
    content     = Column(Text, nullable=False)
    embedding   = Column(Text, nullable=True)   # JSON list of floats (optional)
    tags        = Column(JSON, default=list)    # ['campaign', 'kpi', 'copy', ...]
    importance  = Column(Float, default=0.5)   # 0.0 - 1.0, used for pruning
    created_at  = Column(DateTime, default=func.now())

class ProjectMemory(Base):
    """Per-project persistent facts — KPIs, brand voice, preferences."""
    __tablename__ = "project_memory"
    id          = Column(Integer, primary_key=True)
    project_id  = Column(Integer, nullable=False, index=True, unique=True)
    brand_dna   = Column(JSON, default=dict)   # voice, tone, colors, audience
    kpi_targets = Column(JSON, default=dict)   # targetRoas, targetCpa, etc.
    top_assets  = Column(JSON, default=list)   # cached winner ad list
    insights    = Column(JSON, default=list)   # AI-generated insights
    last_synced = Column(DateTime, default=func.now(), onupdate=func.now())

# ─── Memory Engine ────────────────────────────────────────────────────────────

class MemoryEngine:
    """
    Manages AI memory persistence.
    
    Usage:
        mem = MemoryEngine()
        mem.add(session_id, role="user", content="...", project_id=1)
        history = mem.get_context(session_id, project_id=1, limit=20)
    """

    def __init__(self, db_url: str = "sqlite:///kernel/data/sovereign_v10.db"):
        self.ledger = DNALedger(db_url)
        # Ensure memory tables exist
        try:
            Base.metadata.create_all(self.ledger.engine)
        except Exception as e:
            print(f"[MEMORY] Table init warning: {e}")

    # ── Write ─────────────────────────────────────────────────────────────────

    def add(
        self,
        session_id: str,
        role: str,
        content: str,
        project_id: Optional[int] = None,
        tags: Optional[List[str]] = None,
        importance: float = 0.5,
    ) -> int:
        """Persist a memory entry. Returns the entry id."""
        db = self.ledger.get_session()
        try:
            entry = MemoryEntry(
                session_id=session_id,
                project_id=project_id,
                role=role,
                content=content,
                tags=tags or [],
                importance=importance,
            )
            db.add(entry)
            db.commit()
            db.refresh(entry)
            return entry.id
        finally:
            db.close()

    def update_project_memory(self, project_id: int, **kwargs):
        """
        Upsert project-level persistent memory.
        Accepts: brand_dna, kpi_targets, top_assets, insights (dicts/lists).
        """
        db = self.ledger.get_session()
        try:
            rec = db.query(ProjectMemory).filter_by(project_id=project_id).first()
            if not rec:
                rec = ProjectMemory(project_id=project_id)
                db.add(rec)
            for key, val in kwargs.items():
                if hasattr(rec, key):
                    setattr(rec, key, val)
            db.commit()
        finally:
            db.close()

    # ── Read ──────────────────────────────────────────────────────────────────

    def get_context(
        self,
        session_id: str,
        project_id: Optional[int] = None,
        limit: int = 30,
        roles: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        """Return the last N memory entries for a session, ordered oldest-first."""
        db = self.ledger.get_session()
        try:
            q = db.query(MemoryEntry).filter(MemoryEntry.session_id == session_id)
            if project_id:
                q = q.filter(MemoryEntry.project_id == project_id)
            if roles:
                q = q.filter(MemoryEntry.role.in_(roles))
            entries = q.order_by(MemoryEntry.created_at.desc()).limit(limit).all()
            return [
                {
                    "id": e.id,
                    "role": e.role,
                    "content": e.content,
                    "tags": e.tags,
                    "importance": e.importance,
                    "created_at": e.created_at.isoformat() if e.created_at else None,
                }
                for e in reversed(entries)
            ]
        finally:
            db.close()

    def get_project_memory(self, project_id: int) -> Dict[str, Any]:
        """Return all persistent facts for a project."""
        db = self.ledger.get_session()
        try:
            rec = db.query(ProjectMemory).filter_by(project_id=project_id).first()
            if not rec:
                return {"brand_dna": {}, "kpi_targets": {}, "top_assets": [], "insights": []}
            return {
                "brand_dna":   rec.brand_dna,
                "kpi_targets": rec.kpi_targets,
                "top_assets":  rec.top_assets,
                "insights":    rec.insights,
                "last_synced": rec.last_synced.isoformat() if rec.last_synced else None,
            }
        finally:
            db.close()

    def add_insight(self, project_id: int, insight: str, category: str = "general"):
        """Append an AI-generated insight to project memory."""
        existing = self.get_project_memory(project_id)
        insights = existing.get("insights", [])
        insights.append({
            "text": insight,
            "category": category,
            "added_at": datetime.datetime.utcnow().isoformat(),
        })
        # Keep last 50 insights
        if len(insights) > 50:
            insights = insights[-50:]
        self.update_project_memory(project_id, insights=insights)

    # ── Prune ─────────────────────────────────────────────────────────────────

    def prune_old_entries(self, days_threshold: int = 30, min_importance: float = 0.3):
        """
        Delete low-importance entries older than `days_threshold` days.
        Keeps high-importance entries indefinitely.
        """
        db = self.ledger.get_session()
        try:
            cutoff = datetime.datetime.utcnow() - datetime.timedelta(days=days_threshold)
            deleted = (
                db.query(MemoryEntry)
                .filter(
                    MemoryEntry.created_at < cutoff,
                    MemoryEntry.importance < min_importance,
                )
                .delete(synchronize_session=False)
            )
            db.commit()
            print(f"[MEMORY] Pruned {deleted} old low-importance entries.")
            return deleted
        finally:
            db.close()


# Singleton
memory_engine = MemoryEngine()
