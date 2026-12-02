import requests
import json

url = "http://localhost:2001/api/creative/copy"
payload = {
    "brief": "A super hi-definition ad for EcoStyle targeting 5.0x ROAS.",
    "target_roas": 5.0,
    "tone": "premium",
    "platform": "meta",
    "reference_image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff"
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
