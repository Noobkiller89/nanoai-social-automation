"""
NanoAI Sovereign Launcher — carga .env y arranca RemoteBridge completo.
"""
import os
import sys

ROOT = r"d:\NanoAI"
ENV_PATH = os.path.join(ROOT, ".env")

# Cargar .env antes de importar cualquier módulo del proyecto
if os.path.exists(ENV_PATH):
    with open(ENV_PATH, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, _, value = line.partition("=")
                os.environ.setdefault(key.strip(), value.strip())

# Agregar raíz al path para importar kernel.*
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from kernel.remote_bridge import RemoteBridge
RemoteBridge().run()
