#!/usr/bin/env python3
"""
Setup script for Smart Billing System
This script initializes the database and creates sample users and products.
"""

import sys
import os
from datetime import datetime, timedelta

# Change to backend directory to use the same database as the API
backend_dir = os.path.join(os.path.dirname(__file__), 'backend')
os.chdir(backend_dir)

# Add the backend directory to the Python path
sys.path.insert(0, '.')

try:
    from database import SessionLocal, create_tables, User, Product
    from auth import get_password_hash
    from services import ProductService
    from schemas import ProductCreate
except ImportError as e:
    print(f"Error importing backend modules: {e}")
    print("Please ensure you have installed the required dependencies:")
    print("pip install -r requirements.txt")
    sys.exit(1)

def create_sample_users():
    """Create sample admin and public users"""
    db = SessionLocal()
    
    try:
        # Check if users already exist
        existing_admin = db.query(User).filter(User.username == "admin").first()
        existing_public = db.query(User).filter(User.username == "public").first()
        
        if not existing_admin:
            admin_user = User(
                username="admin",
                email="admin@smartbilling.com",
                hashed_password=get_password_hash("admin123"),
                role="admin"
            )
            db.add(admin_user)
            print("✓ Created admin user (username: admin, password: admin123)")
        
        if not existing_public:
            public_user = User(
                username="public",
                email="public@smartbilling.com",
                hashed_password=get_password_hash("public123"),
                role="public"
            )
            db.add(public_user)
            print("✓ Created public user (username: public, password: public123)")
        
        db.commit()
        print("✓ Sample users created successfully")
        
    except Exception as e:
        print(f"✗ Error creating users: {e}")
        db.rollback()
    finally:
        db.close()

def create_sample_products():
    """Create sample products for testing"""
    db = SessionLocal()
    
    try:
        # Sample products data
        sample_products = [
            {
                "name": "Fresh Milk",
                "quantity": 50,
                "price": 60.0,
                "manufacturing_date": (datetime.now() - timedelta(days=2)).strftime("%Y-%m-%d"),
                "days_to_expiry": 5,
                "perishability": 8
            },
            {
                "name": "Organic Eggs",
                "quantity": 100,
                "price": 120.0,
                "manufacturing_date": (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d"),
                "days_to_expiry": 10,
                "perishability": 7
            },
            {
                "name": "Whole Wheat Bread",
                "quantity": 30,
                "price": 45.0,
                "manufacturing_date": (datetime.now() - timedelta(days=3)).strftime("%Y-%m-%d"),
                "days_to_expiry": 3,
                "perishability": 9
            },
            {
                "name": "Fresh Tomatoes",
                "quantity": 75,
                "price": 80.0,
                "manufacturing_date": (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d"),
                "days_to_expiry": 7,
                "perishability": 6
            },
            {
                "name": "Organic Bananas",
                "quantity": 60,
                "price": 90.0,
                "manufacturing_date": datetime.now().strftime("%Y-%m-%d"),
                "days_to_expiry": 5,
                "perishability": 5
            }
        ]
        
        for product_data in sample_products:
            # Check if product already exists
            existing_product = db.query(Product).filter(Product.name == product_data["name"]).first()
            if not existing_product:
                product_create = ProductCreate(**product_data)
                ProductService.create_product(db, product_create)
                print(f"✓ Created product: {product_data['name']}")
        
        print("✓ Sample products created successfully")
        
    except Exception as e:
        print(f"✗ Error creating products: {e}")
        db.rollback()
    finally:
        db.close()

def main():
    """Main setup function"""
    print("🚀 Setting up Smart Billing System...")
    print(f"📂 Working in: {os.getcwd()}")
    print("=" * 50)
    
    # Create database tables
    print("📊 Creating database tables...")
    create_tables()
    print("✓ Database tables created")
    
    # Create sample users
    print("\n👥 Creating sample users...")
    create_sample_users()
    
    # Create sample products
    print("\n📦 Creating sample products...")
    create_sample_products()
    
    print("\n" + "=" * 50)
    print("✅ Setup completed successfully!")
    print("\n📋 Login Credentials:")
    print("   Admin: username=admin, password=admin123")
    print("   Public: username=public, password=public123")
    print("\n🚀 To start the application:")
    print("   1. Backend: python -m uvicorn backend.main:app --reload")
    print("   2. Frontend: cd frontend && npm start")
    print("\n🌐 Access the application at:")
    print("   Frontend: http://localhost:3000")
    print("   API Docs: http://localhost:8000/docs")

if __name__ == "__main__":
    main()
