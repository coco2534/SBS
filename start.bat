@echo off
echo 🚀 Smart Billing System - Quick Start
echo ======================================

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed. Please install Python 3.8+ first.
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js 16+ first.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if errorlevel 1 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo ✅ Prerequisites check passed

REM Create virtual environment if it doesn't exist
if not exist "venv" (
    echo 📦 Creating Python virtual environment...
    python -m venv venv
)

REM Activate virtual environment
echo 🔧 Activating virtual environment...
call venv\Scripts\activate.bat

REM Install Python dependencies
echo 📥 Installing Python dependencies...
pip install -r requirements.txt

REM Initialize database
echo 🗄️ Initializing database...
python setup.py

REM Install frontend dependencies
echo 📥 Installing frontend dependencies...
npm install

echo.
echo ✅ Setup completed successfully!
echo.
echo 🚀 To start the application:
echo.
echo 1. Start the backend server:
echo    venv\Scripts\activate.bat
echo    python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
echo.
echo 2. In a new terminal, start the frontend:
echo    npm start
echo.
echo 🌐 Access the application at:
echo    Frontend: http://localhost:3000
echo    API Docs: http://localhost:8000/docs
echo.
echo 👤 Login Credentials:
echo    Admin: username=admin, password=admin123
echo    Public: username=public, password=public123
echo.
echo 📖 For more information, see README.md
pause
