import os
import json
from typing import Optional, List, Dict, Any
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()

class CloudBridge:
    """
    Sovereign CloudBridge V10
    Unified interface for Gemini 2.0 Flash/Pro with direct JSON support.
    """
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if not self.api_key:
            raise ValueError("API Key (GEMINI_API_KEY or GOOGLE_API_KEY) not found in environment variables.")
        self.client = genai.Client(api_key=self.api_key)
        self.default_model = "gemini-2.5-flash"

    async def generate_text(self, prompt: str, model_type: str = "flash") -> str:
        model_name = "gemini-2.5-flash"
        response = self.client.models.generate_content(
            model=model_name,
            contents=prompt
        )
        return response.text

    async def generate_json(self, prompt: str, schema: Dict[str, Any], model_type: str = "flash") -> Dict[str, Any]:
        """Generates structured JSON output using a provided schema."""
        model_name = "gemini-2.5-flash"
        response = self.client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=schema,
            ),
        )
        return json.loads(response.text)

    async def generate_image(self, prompt: str) -> Optional[str]:
        """Uses Imagen 3 via Gemini API (if available) or placeholders for now."""
        # Note: Depending on the specific SDK version, this might vary.
        # Fallback to simulated URL for UI testing if not natively supported in this bridge.
        return f"https://api.placeholder.ai/image?prompt={prompt}"

bridge = CloudBridge()
