#!/usr/bin/env python3
"""
Test script to verify the Smart Billing System setup
"""

import sys
import os
from datetime import datetime, timedelta

def test_imports():
    """Test if all required modules can be imported"""
    print("Testing imports...")
    
    try:
        # Add backend to path
        sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))
        
        # Test backend imports
        from database import SessionLocal, create_tables, User, Product
        from auth import get_password_hash, authenticate_user
        from services import ProductService, SaleService, DashboardService
        from schemas import ProductCreate, UserCreate
        
        print("✓ All backend imports successful")
        return True
        
    except ImportError as e:
        print(f"✗ Import error: {e}")
        return False

def test_database_connection():
    """Test database connection and table creation"""
    print("Testing database connection...")
    
    try:
        from database import SessionLocal, create_tables
        
        # Create tables
        create_tables()
        print("✓ Database tables created successfully")
        
        # Test session
        db = SessionLocal()
        db.close()
        print("✓ Database session works")
        return True
        
    except Exception as e:
        print(f"✗ Database error: {e}")
        return False

def test_sample_data_creation():
    """Test creating sample data"""
    print("Testing sample data creation...")
    
    try:
        from database import SessionLocal, User, Product
        from auth import get_password_hash
        from services import ProductService
        from schemas import ProductCreate
        
        db = SessionLocal()
        
        # Test user creation
        test_user = User(
            username="test_user",
            email="test@example.com",
            hashed_password=get_password_hash("test123"),
            role="public"
        )
        db.add(test_user)
        db.commit()
        print("✓ Test user created")
        
        # Test product creation
        test_product_data = ProductCreate(
            name="Test Product",
            quantity=10,
            price=50.0,
            manufacturing_date=datetime.now(),
            days_to_expiry=7,
            perishability=5
        )
        
        product = ProductService.create_product(db, test_product_data)
        print(f"✓ Test product created: {product.name}")
        
        # Cleanup
        db.delete(test_user)
        db.delete(product)
        db.commit()
        db.close()
        
        return True
        
    except Exception as e:
        print(f"✗ Sample data creation error: {e}")
        return False

def test_dynamic_pricing():
    """Test dynamic pricing calculation"""
    print("Testing dynamic pricing...")
    
    try:
        from services import DynamicPricingService
        from database import Product
        
        # Create a test product
        test_product = Product(
            name="Test Product",
            quantity=100,
            price=100.0,
            manufacturing_date=datetime.now() - timedelta(days=5),
            days_to_expiry=2,
            perishability=8
        )
        
        discount = DynamicPricingService.calculate_dynamic_discount(test_product)
        print(f"✓ Dynamic discount calculated: {discount}%")
        
        if 0 <= discount <= 50:
            print("✓ Discount is within valid range")
            return True
        else:
            print("✗ Discount is outside valid range")
            return False
            
    except Exception as e:
        print(f"✗ Dynamic pricing error: {e}")
        return False

def main():
    """Run all tests"""
    print("🧪 Smart Billing System - Setup Test")
    print("=" * 50)
    
    tests = [
        test_imports,
        test_database_connection,
        test_sample_data_creation,
        test_dynamic_pricing
    ]
    
    passed = 0
    total = len(tests)
    
    for test in tests:
        try:
            if test():
                passed += 1
        except Exception as e:
            print(f"✗ Test failed with exception: {e}")
        print()
    
    print("=" * 50)
    print(f"Test Results: {passed}/{total} tests passed")
    
    if passed == total:
        print("✅ All tests passed! The system is ready to use.")
        print("\n🚀 To start the application:")
        print("   1. Backend: python -m uvicorn backend.main:app --reload")
        print("   2. Frontend: npm start")
    else:
        print("❌ Some tests failed. Please check the errors above.")
        sys.exit(1)

if __name__ == "__main__":
    main()
