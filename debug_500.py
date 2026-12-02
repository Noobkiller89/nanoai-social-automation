import requests
import json

url = "http://localhost:2001/api/generate/image"
payload = {
    "prompt": "una fotografia hiperrealista de un bosque",
    "style": "photorealistic",
    "format": "1:1",
    "client_id": 123,
    "brand_context": "Test Client - E-commerce. TARGET MANDATE: SALES.",
    "winner_context": {
        "roas": 5.0,
        "ctr": 1.2,
        "platform": "meta",
        "name": "Acme Ad",
        "objective": "sales"
    }
}

try:
    response = requests.post(url, json=payload)
    print("STATUS:", response.status_code)
    try:
        print("BODY:", json.dumps(response.json(), indent=2))
    except:
        print("BODY:", response.text)
except Exception as e:
    print("Request Exception:", str(e))
