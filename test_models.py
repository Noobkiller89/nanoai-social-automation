import os
from dotenv import load_dotenv
load_dotenv()

from google import genai
client = genai.Client()

print("Listing models...")
try:
    models = client.models.list()
    for m in models:
        if "imagen" in m.name.lower() or "image" in m.name.lower():
            print("-", m.name)
except Exception as e:
    print("Error:", e)
