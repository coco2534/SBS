# Smart Billing Inventory System

A comprehensive billing and inventory management system with dynamic pricing based on product perishability, expiry dates, and stock levels.

## Features

- **Dynamic Pricing**: Automatic discount calculation based on:
  - Days until expiry (0-50% discount)
  - Stock levels (0-20% discount)
  - Perishability rating (0-20% discount)
- **Inventory Management**: Add, edit, delete products with expiry tracking
- **Sales Management**: Process sales with automatic inventory updates
- **User Authentication**: Admin and public user roles
- **Real-time Dashboard**: View sales statistics and inventory status
- **Responsive UI**: Modern React-based frontend with Bootstrap


## 🌐 Web Deployment - Quick Start

The Smart Billing System is now ready to run as a web application! 

### One-Click Deployment
```bash
chmod +x deploy.sh
./deploy.sh
```

### Manual Docker Deployment
```bash
# React frontend (recommended)
docker compose up --build

# HTML frontend (lightweight)
docker compose --profile html-only up --build
```

### Access Your Web Application
- **Frontend**: http://localhost or http://localhost:8080
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

### Default Login Credentials
- **Admin**: username=`admin`, password=`admin123`
- **Public**: username=`public`, password=`public123`

📖 **Detailed deployment guide**: See [DEPLOYMENT.md](DEPLOYMENT.md)

---

## Quick Start

### Prerequisites

- Python 3.8+
- Node.js 16+
- npm

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd smart-billing-inventory
   ```

2. **Run the setup script**
   ```bash
   # Windows
   start.bat
   
   # Linux/Mac
   chmod +x start.sh
   ./start.sh
   ```

3. **Start the application**
   ```bash
   # Terminal 1 - Backend
   python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
   
   # Terminal 2 - Frontend
   npm start
   ```

### Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up --build
```

## API Documentation

Once the backend is running, visit:
- **API Docs**: http://localhost:8000/docs
- **Frontend**: http://localhost:3000

## Login Credentials

- **Admin User**: 
  - Username: `admin`
  - Password: `admin123`
- **Public User**: 
  - Username: `public`
  - Password: `public123`

## Project Structure

```
smart-billing-inventory/
├── backend/                 # FastAPI backend
│   ├── main.py             # Main API application
│   ├── database.py         # Database models and setup
│   ├── schemas.py          # Pydantic schemas
│   ├── auth.py             # Authentication logic
│   └── services.py         # Business logic services
├── src/                    # React frontend
│   ├── components/         # React components
│   ├── context/           # React context providers
│   └── App.js             # Main React app
├── docker-compose.yml      # Docker configuration
├── requirements.txt        # Python dependencies
├── package.json           # Node.js dependencies
└── setup.py              # Database initialization
```

## Dynamic Pricing Algorithm

The system calculates discounts using a weighted formula:

1. **Expiry Discount (50% weight)**: Based on days until expiry
   - Expired: 50% discount
   - ≤2 days: 40% discount
   - ≤5 days: 25% discount
   - ≤7 days: 15% discount
   - >7 days: Gradual decrease

2. **Stock Discount (30% weight)**: Based on inventory levels
   - >80 units: 20% discount
   - >50 units: 10% discount
   - >20 units: 5% discount
   - ≤20 units: 0% discount

3. **Perishability Discount (20% weight)**: Based on product rating (1-10)
   - Formula: `perishability_rating × 2%`

**Final Discount = (expiry_discount × 0.5) + (stock_discount × 0.3) + (perishability_discount × 0.2)**

Maximum discount is capped at 50%.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
