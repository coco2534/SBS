#!/usr/bin/env python3
"""
Startup script for the Smart Billing System backend
"""

import sys
import os
import subprocess

# Add the backend directory to the Python path
backend_path = os.path.join(os.path.dirname(__file__), 'backend')
sys.path.insert(0, backend_path)

if __name__ == "__main__":
    # Change to backend directory and run uvicorn
    os.chdir('backend')
    subprocess.run([
        sys.executable, '-m', 'uvicorn', 'main:app', '--reload', 
        '--host', '0.0.0.0', '--port', '8000'
    ])
