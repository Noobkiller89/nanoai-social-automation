#!/bin/bash
export GEMINI_API_KEY=$(grep GEMINI_API_KEY .env | cut -d '=' -f2)
# Add other keys from .env if needed
if [ -d "venv_win" ]; then
    ./venv_win/Scripts/python -m kernel.orchestrator
else
    ./venv/bin/python3 -m kernel.orchestrator
fi
