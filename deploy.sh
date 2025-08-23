#!/bin/bash

echo "🌐 Smart Billing System - Web Deployment"
echo "========================================"

# Check if Docker is available
if command -v docker &> /dev/null && command -v docker compose &> /dev/null; then
    echo "🐳 Docker detected. Starting with Docker Compose..."
    echo ""
    echo "Choose deployment option:"
    echo "1) React Frontend + Backend (Production)"
    echo "2) HTML Frontend + Backend (Lightweight)"
    echo "3) Development Mode (React dev server)"
    read -p "Enter choice (1-3): " choice

    case $choice in
        1)
            echo "🚀 Starting React Frontend + Backend..."
            docker compose up --build -d
            echo ""
            echo "✅ Services started!"
            echo "🌐 Frontend: http://localhost"
            echo "🔧 Backend API: http://localhost:8000"
            echo "📚 API Docs: http://localhost:8000/docs"
            ;;
        2)
            echo "🚀 Starting HTML Frontend + Backend..."
            docker compose --profile html-only up --build -d
            echo ""
            echo "✅ Services started!"
            echo "🌐 Frontend: http://localhost:8080"
            echo "🔧 Backend API: http://localhost:8000"
            echo "📚 API Docs: http://localhost:8000/docs"
            ;;
        3)
            echo "🚀 Starting Development Mode..."
            # Start backend in background
            docker compose up backend --build -d
            
            # Start frontend in development mode
            cd frontend && npm install && npm start &
            echo ""
            echo "✅ Development servers starting..."
            echo "🌐 Frontend: http://localhost:3000"
            echo "🔧 Backend API: http://localhost:8000"
            echo "📚 API Docs: http://localhost:8000/docs"
            ;;
        *)
            echo "Invalid choice. Starting React Frontend + Backend..."
            docker compose up --build -d
            ;;
    esac

    echo ""
    echo "🔍 To monitor logs:"
    echo "   docker compose logs -f"
    echo ""
    echo "🛑 To stop services:"
    echo "   docker compose down"
    
else
    echo "⚠️  Docker not found. Starting manual setup..."
    
    # Check Python and Node
    if ! command -v python3 &> /dev/null; then
        echo "❌ Python 3 is required. Please install Python 3.8+ first."
        exit 1
    fi
    
    if ! command -v node &> /dev/null; then
        echo "⚠️  Node.js not found. HTML frontend will be used instead of React."
    fi
    
    # Setup Python environment
    if [ ! -d "venv" ]; then
        echo "📦 Creating Python virtual environment..."
        python3 -m venv venv
    fi
    
    echo "🔧 Activating virtual environment..."
    source venv/bin/activate
    
    echo "📥 Installing Python dependencies..."
    pip install -r requirements.txt
    
    echo "🗄️  Initializing database..."
    python setup.py
    
    echo "🚀 Starting backend server..."
    uvicorn main:app --host 0.0.0.0 --port 8000 &
    BACKEND_PID=$!
    
    # Wait for backend to start
    sleep 3
    
    if command -v node &> /dev/null; then
        echo "🌐 Starting React frontend..."
        cd frontend
        npm install
        npm start &
        FRONTEND_PID=$!
        echo ""
        echo "✅ Services started!"
        echo "🌐 Frontend: http://localhost:3000"
    else
        echo "🌐 Starting HTML frontend..."
        cd frontend/public
        python3 -m http.server 8080 &
        FRONTEND_PID=$!
        echo ""
        echo "✅ Services started!"
        echo "🌐 Frontend: http://localhost:8080"
    fi
    
    echo "🔧 Backend API: http://localhost:8000"
    echo "📚 API Docs: http://localhost:8000/docs"
    
    # Cleanup function
    cleanup() {
        echo ""
        echo "🛑 Stopping services..."
        kill $BACKEND_PID 2>/dev/null || true
        kill $FRONTEND_PID 2>/dev/null || true
        exit 0
    }
    
    # Set up signal handlers
    trap cleanup SIGTERM SIGINT
    
    echo ""
    echo "📱 Login Credentials:"
    echo "   Admin: admin / admin123"
    echo "   Public: public / public123"
    echo ""
    echo "Press Ctrl+C to stop all services..."
    
    # Wait for services
    wait
fi