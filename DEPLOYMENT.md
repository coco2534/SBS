# Smart Billing System - Web Deployment Guide

This document describes how to deploy the Smart Billing System as a web application.

## 🌐 Web Deployment Options

The system offers multiple deployment methods:

### 1. Docker Compose (Recommended for Production)

#### Quick Start
```bash
# Clone the repository
git clone <repository-url>
cd smart-billing-inventory

# Start with React frontend
docker compose up --build

# Or start with HTML frontend only
docker compose --profile html-only up --build
```

#### Services
- **Backend API**: http://localhost:8000
- **React Frontend**: http://localhost:80 (default)
- **HTML Frontend**: http://localhost:8080 (with profile)
- **API Documentation**: http://localhost:8000/docs

### 2. Manual Deployment

#### Backend Setup
```bash
# Install Python dependencies
python3 -m venv venv
source venv/bin/activate  # Linux/Mac
# or
venv\Scripts\activate     # Windows

pip install -r requirements.txt

# Initialize database
python setup.py

# Start backend server
uvicorn main:app --host 0.0.0.0 --port 8000
```

#### Frontend Options

**Option A: React Development Server**
```bash
cd frontend
npm install
npm start
# Accessible at http://localhost:3000
```

**Option B: Static HTML Server**
```bash
cd frontend/public
python3 -m http.server 8080
# Accessible at http://localhost:8080
```

**Option C: Production React Build**
```bash
cd frontend
npm install
npm run build
# Serve the build folder with any web server
```

## 🔧 Configuration

### Environment Variables

**Backend (main.py)**
- `JWT_SECRET_KEY`: Secret key for JWT tokens
- `DATABASE_URL`: SQLite database path (default: `sqlite:///./smart_billing.db`)

**Frontend**
- `REACT_APP_API_URL`: Backend API URL (for React builds)

### CORS Configuration

The backend is configured to allow all origins (`"*"`) for web deployment. For production, update the CORS settings in `main.py`:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://yourdomain.com"],  # Specify your domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## 🚀 Production Deployment

### Using Docker with Nginx

1. **Build the application**:
```bash
docker compose up --build -d
```

2. **Configure reverse proxy** (optional):
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api/ {
        proxy_pass http://localhost:8000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /docs {
        proxy_pass http://localhost:8000/docs;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Cloud Deployment

The application is ready for deployment on:

- **Heroku**: Use the provided `Dockerfile.backend` and set up build packs
- **AWS ECS**: Deploy using the Docker Compose configuration
- **Google Cloud Run**: Build and deploy the Docker containers
- **Azure Container Instances**: Use the Docker Compose setup
- **DigitalOcean App Platform**: Deploy directly from this repository

### Environment-Specific Considerations

**Development**: Use `npm start` for React and `uvicorn` with `--reload`
**Staging**: Use Docker Compose with volume mounts for easy updates
**Production**: Use built React app with Nginx, secure database, HTTPS

## 📱 Features Available on Web

✅ **Full Functionality Available**:
- Dynamic pricing based on expiry dates, stock levels, and perishability
- Real-time inventory management
- Shopping cart with automatic discount calculation
- Admin panel for product management
- User authentication (Admin/Public roles)
- Responsive design for mobile and desktop
- RESTful API with automatic documentation

## 🔐 Default Login Credentials

- **Admin User**: 
  - Username: `admin`
  - Password: `admin123`
  
- **Public User**: 
  - Username: `public`
  - Password: `public123`

**⚠️ Important**: Change these credentials in production by modifying `setup.py`

## 🛠️ API Endpoints

The system exposes a REST API accessible at:

- **Root**: `GET /` - API information
- **Health**: `GET /health` - Health check
- **Products**: `GET /api/products` - List all products
- **Login**: `POST /api/login` - User authentication
- **Cart**: `POST /api/checkout` - Process checkout
- **Documentation**: `GET /docs` - Interactive API documentation

## 🔍 Monitoring and Logs

### Health Checks
The backend includes health check endpoints:
```bash
curl http://localhost:8000/health
```

### Docker Health Checks
Docker containers include health checks that restart services automatically if they fail.

### Logging
- Backend logs are available through Docker: `docker logs <container_name>`
- Frontend access logs via web server logs
- Application logs in browser console for debugging

## 🐛 Troubleshooting

### Common Issues

1. **API Connection Failed**:
   - Ensure backend is running on port 8000
   - Check CORS configuration
   - Verify network connectivity

2. **Database Errors**:
   - Run `python setup.py` to initialize database
   - Check file permissions for SQLite database

3. **Frontend Not Loading**:
   - Verify all dependencies are installed (`npm install`)
   - Check console for JavaScript errors
   - Ensure API endpoints are accessible

4. **Docker Build Fails**:
   - Clear Docker cache: `docker system prune`
   - Rebuild without cache: `docker compose build --no-cache`

### Debug Mode

Enable debug logging by setting environment variables:
```bash
export LOG_LEVEL=debug
export UVICORN_LOG_LEVEL=debug
```

## 📊 Performance Considerations

- **Database**: Consider PostgreSQL for production instead of SQLite
- **Caching**: Add Redis for session management and caching
- **Load Balancing**: Use multiple backend instances behind a load balancer
- **CDN**: Serve static assets through a CDN for better performance
- **SSL/HTTPS**: Always use HTTPS in production

---

The Smart Billing System is now successfully configured to run as a fully functional web application! 🎉