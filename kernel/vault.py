from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, ForeignKey, JSON, func, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
import datetime
import os
import json
from cryptography.fernet import Fernet

Base = declarative_base()

class Company(Base):
    __tablename__ = 'companies'
    id = Column(Integer, primary_key=True)
    name = Column(String(255), nullable=False)
    type = Column(String(50)) # 'brand' or 'agency'
    created_at = Column(DateTime, default=func.now())
    projects = relationship("Project", back_populates="company")

class Project(Base):
    __tablename__ = 'projects'
    id = Column(Integer, primary_key=True)
    company_id = Column(Integer, ForeignKey('companies.id'))
    name = Column(String(255), nullable=False)
    industry = Column(String(100))
    mission_statement = Column(Text)
    created_at = Column(DateTime, default=func.now())
    
    company = relationship("Company", back_populates="projects")
    campaigns = relationship("Campaign", back_populates="project")
    integrations = relationship("IntegrationVault", back_populates="project")

class Campaign(Base):
    __tablename__ = 'campaigns'
    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey('projects.id'))
    external_id = Column(String(255), unique=True)
    name = Column(String(255), nullable=False)
    status = Column(String(50)) # 'active', 'paused', 'completed'
    platform = Column(String(50))
    budget = Column(Float)
    start_date = Column(DateTime)
    end_date = Column(DateTime)
    
    project = relationship("Project", back_populates="campaigns")
    assets = relationship("Asset", back_populates="campaign")
    metrics = relationship("Metric", back_populates="campaign")

class IntegrationVault(Base):
    __tablename__ = 'integration_vault'
    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey('projects.id'))
    platform = Column(String(50), nullable=False)
    access_token = Column(Text, nullable=False) # Changed to Text for encrypted base64
    account_id = Column(String(255))
    status = Column(String(50), default='active')
    last_synced = Column(DateTime, default=func.now())
    
    project = relationship("Project", back_populates="integrations")

class Metric(Base):
    __tablename__ = 'metrics'
    id = Column(Integer, primary_key=True)
    campaign_id = Column(Integer, ForeignKey('campaigns.id'))
    timestamp = Column(DateTime, default=func.now())
    spend = Column(Float, default=0.0)
    revenue = Column(Float, default=0.0)
    clicks = Column(Integer, default=0)
    impressions = Column(Integer, default=0)
    conversions = Column(Integer, default=0)
    roas = Column(Float)
    raw_response = Column(JSON) # Storing original API JSON
    
    campaign = relationship("Campaign", back_populates="metrics")

class Asset(Base):
    __tablename__ = 'assets'
    id = Column(Integer, primary_key=True)
    campaign_id = Column(Integer, ForeignKey('campaigns.id'), nullable=True)
    type = Column(String(50)) # 'image', 'text', 'video'
    content = Column(Text)
    url = Column(String(512))
    dna_sequence = Column(JSON)
    created_at = Column(DateTime, default=func.now())
    
    campaign = relationship("Campaign", back_populates="assets")

class SessionState(Base):
    __tablename__ = 'session_states'
    id = Column(Integer, primary_key=True)
    session_id = Column(String(255), unique=True)
    current_section = Column(String(50))
    current_step = Column(Integer)
    context_data = Column(JSON)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

import os

class DNALedger:
    def __init__(self, db_url=None):
        if db_url is None:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            data_dir = os.path.join(base_dir, "data")
            os.makedirs(data_dir, exist_ok=True)
            db_path = os.path.join(data_dir, "sovereign_v10.db")
            db_url = f"sqlite:///{db_path}"
        
        self.engine = create_engine(db_url)
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        
        # V10 Security: Vault Key Initialization
        self.vault_key = os.getenv("VAULT_SECRET_KEY")
        if not self.vault_key:
            # Fallback for dev mode only - In production this should be in .env
            print("[WARNING] VAULT_SECRET_KEY not found in .env. Using ephemeral key for this session.")
            self.vault_key = Fernet.generate_key().decode()
        
        self.cipher = Fernet(self.vault_key.encode())

    def encrypt_token(self, plaintext: str) -> str:
        """Encrypts building a token for storage."""
        if not plaintext: return ""
        return self.cipher.encrypt(plaintext.encode()).decode()

    def decrypt_token(self, ciphertext: str) -> str:
        """Decrypts a token for in-memory use only."""
        if not ciphertext: return ""
        if ciphertext.startswith("DEMO"): return ciphertext
        try:
            return self.cipher.decrypt(ciphertext.encode()).decode()
        except Exception:
            return ciphertext

    def get_session(self):
        return self.Session()
