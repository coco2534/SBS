#!/bin/bash
# Production startup script

echo "🚀 Starting Smart Billing System in production..."

# Setup database
echo "📊 Setting up database..."
python setup.py

# Start backend
echo "🔧 Starting backend server..."
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
