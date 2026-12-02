import os

class ConfigManager:
    """
    V10 Motor Configuration - Centralized via Environment Variables
    """
    
    @property
    def meta_batch_size(self) -> int:
        return int(os.getenv("META_BATCH_SIZE", 5))
        
    @property
    def meta_batch_delay(self) -> int:
        return int(os.getenv("META_BATCH_DELAY", 8))
        
    @property
    def meta_usage_threshold(self) -> float:
        return float(os.getenv("META_USAGE_THRESHOLD", 0.80))

    @property
    def google_batch_size(self) -> int:
        return int(os.getenv("GOOGLE_BATCH_SIZE", 3))

    @property
    def google_batch_delay(self) -> int:
        return int(os.getenv("GOOGLE_BATCH_DELAY", 10))

    # KPI Defaults
    @property
    def default_target_roas(self) -> float:
        return float(os.getenv("DEFAULT_TARGET_ROAS", 4.0))

    @property
    def default_target_cpa(self) -> float:
        return float(os.getenv("DEFAULT_TARGET_CPA", 50.0))

config = ConfigManager()
