#!/bin/bash

echo "🚀 Smart Billing System - Quick Start"
echo "======================================"

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.8+ first."
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "📦 Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "🔧 Activating virtual environment..."
source venv/bin/activate

# Install Python dependencies
echo "📥 Installing Python dependencies..."
pip install -r requirements.txt

# Initialize database
echo "🗄️ Initializing database..."
python setup.py

# Install frontend dependencies
echo "📥 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo ""
echo "✅ Setup completed successfully!"
echo ""
echo "🚀 To start the application:"
echo ""
echo "1. Start the backend server:"
echo "   source venv/bin/activate"
echo "   python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000"
echo ""
echo "2. In a new terminal, start the frontend:"
echo "   cd frontend"
echo "   npm start"
echo ""
echo "🌐 Access the application at:"
echo "   Frontend: http://localhost:3000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "👤 Login Credentials:"
echo "   Admin: username=admin, password=admin123"
echo "   Public: username=public, password=public123"
echo ""
echo "📖 For more information, see README.md"

# Smart Billing System Startup Script for Linux

echo "🚀 Starting Smart Billing System..."

# Kill any existing processes
echo "🧹 Cleaning up existing processes..."
pkill -f "uvicorn main:app" || true
pkill -f "react-scripts start" || true
pkill -f "python3 -m http.server" || true
sleep 3

# Function to check if port is in use
check_port() {
    lsof -i :$1 >/dev/null 2>&1
}

# Function to wait for service to be ready
wait_for_service() {
    local url=$1
    local name=$2
    local max_attempts=30
    local attempt=1
    
    echo "⏳ Waiting for $name to be ready..."
    while [ $attempt -le $max_attempts ]; do
        if curl -s $url >/dev/null 2>&1; then
            echo "✅ $name is ready!"
            return 0
        fi
        sleep 2
        attempt=$((attempt + 1))
    done
    echo "❌ $name failed to start after $max_attempts attempts"
    return 1
}

# Start backend
echo "📊 Starting FastAPI backend..."
cd /workspaces/SBS
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate
pip install -q fastapi uvicorn sqlalchemy pydantic python-multipart

# Start backend in background
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

# Wait for backend to be ready
if wait_for_service "http://localhost:8000" "Backend API"; then
    echo "🌐 Backend running at: http://localhost:8000"
    echo "📖 API Docs at: http://localhost:8000/docs"
else
    echo "❌ Backend failed to start"
    kill $BACKEND_PID 2>/dev/null || true
    exit 1
fi

# Choose frontend method
echo ""
echo "Choose frontend option:"
echo "1) React frontend (recommended)"
echo "2) Simple HTML frontend"
echo "3) Both (React on 3000, HTML on 8080)"
read -p "Enter choice (1-3): " choice

case $choice in
    1)
        echo "🌐 Starting React frontend..."
        cd frontend
        if [ ! -d "node_modules" ]; then
            echo "Installing npm dependencies..."
            npm install
        fi
        npm start &
        FRONTEND_PID=$!
        
        if wait_for_service "http://localhost:3000" "React Frontend"; then
            echo "✅ React frontend ready at: http://localhost:3000"
        else
            echo "❌ React frontend failed to start"
        fi
        ;;
    2)
        echo "🌐 Starting HTML frontend..."
        cd frontend/public
        python3 -m http.server 8080 &
        FRONTEND_PID=$!
        sleep 3
        echo "✅ HTML frontend ready at: http://localhost:8080"
        ;;
    3)
        echo "🌐 Starting both frontends..."
        cd frontend
        if [ ! -d "node_modules" ]; then
            echo "Installing npm dependencies..."
            npm install
        fi
        npm start &
        REACT_PID=$!
        
        cd public
        python3 -m http.server 8080 &
        HTML_PID=$!
        
        sleep 5
        echo "✅ React frontend: http://localhost:3000"
        echo "✅ HTML frontend: http://localhost:8080"
        ;;
    *)
        echo "Invalid choice, starting React frontend..."
        cd frontend
        npm install
        npm start &
        FRONTEND_PID=$!
        ;;
esac

echo ""
echo "🎉 Smart Billing System is ready!"
echo ""
echo "📍 Services:"
echo "   Backend API: http://localhost:8000"
echo "   API Documentation: http://localhost:8000/docs"
if [ "$choice" = "1" ] || [ "$choice" = "3" ]; then
    echo "   React Frontend: http://localhost:3000"
fi
if [ "$choice" = "2" ] || [ "$choice" = "3" ]; then
    echo "   HTML Frontend: http://localhost:8080"
fi
echo ""
echo "🔐 Login Credentials:"
echo "   Admin: admin / admin123"
echo "   Public: public / public123"
echo ""
echo "Press Ctrl+C to stop all services"

# Cleanup function
cleanup() {
    echo ""
    echo "🛑 Stopping all services..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    kill $REACT_PID 2>/dev/null || true
    kill $HTML_PID 2>/dev/null || true
    pkill -f "uvicorn main:app" || true
    pkill -f "react-scripts start" || true
    pkill -f "python3 -m http.server" || true
    echo "✅ All services stopped"
    exit 0
}

# Handle Ctrl+C
trap cleanup SIGINT SIGTERM

# Keep script running
wait
