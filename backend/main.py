from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
from typing import List

from database import get_db, create_tables, User
from schemas import (
    UserCreate, User as UserSchema, Token, ProductCreate, ProductUpdate, 
    Product, SaleCreate, SaleResponse, DashboardStats, CartItemResponse
)
from auth import (
    authenticate_user, create_access_token, get_current_user, 
    get_password_hash, require_admin, ACCESS_TOKEN_EXPIRE_MINUTES
)
from services import ProductService, SaleService, DashboardService

# Create FastAPI app
app = FastAPI(
    title="Smart Billing System API",
    description="A comprehensive billing and inventory management system with dynamic pricing",
    version="1.0.0"
)

# CORS: allow local dev and Codespaces domains
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https://.*\.github\.dev$",
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Optional: simple root to avoid 404 on "/"
@app.get("/")
def root():
    return {"message": "Smart Billing System API. See /docs and /api/health."}

# Health check used by the frontend
@app.get("/api/health")
def health():
    return {"status": "ok"}

# Debug endpoint to check users and authentication
@app.get("/api/debug/users")
def debug_users(db: Session = Depends(get_db)):
    import os
    from database import DATABASE_URL
    
    users = db.query(User).all()
    result = []
    for user in users:
        result.append({
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "has_password": bool(user.hashed_password)
        })
    
    return {
        "database_url": DATABASE_URL if 'DATABASE_URL' in globals() else "not found",
        "current_dir": os.getcwd(),
        "db_file_exists": os.path.exists("backend/smart_billing.db"),
        "root_db_exists": os.path.exists("smart_billing.db"),
        "user_count": len(users),
        "users": result
    }

@app.post("/api/debug/test-auth")
def debug_auth(username: str, password: str, db: Session = Depends(get_db)):
    from auth import authenticate_user, verify_password
    
    # Check if user exists
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return {"error": "User not found", "username": username}
    
    # Test password verification
    password_valid = verify_password(password, user.hashed_password)
    
    # Test authenticate_user function
    auth_result = authenticate_user(db, username, password)
    
    return {
        "user_exists": True,
        "username": user.username,
        "password_valid": password_valid,
        "auth_result": bool(auth_result),
        "stored_hash": user.hashed_password[:20] + "..." if user.hashed_password else None
    }

# Create database tables on startup
@app.on_event("startup")
async def startup_event():
    create_tables()

# Authentication endpoints
@app.post("/api/login", response_model=Token)
async def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

# Keep the original /token endpoint for compatibility
@app.post("/token", response_model=Token)
async def login_for_access_token_compat(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    return await login_for_access_token(form_data, db)

@app.post("/api/register", response_model=UserSchema)
async def register_user(user_data: UserCreate, db: Session = Depends(get_db)):
    # Check if user already exists
    existing_user = db.query(User).filter(User.username == user_data.username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    existing_email = db.query(User).filter(User.email == user_data.email).first()
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    db_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_password,
        role=user_data.role
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.get("/api/users/me", response_model=UserSchema)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

# Product endpoints
@app.get("/products", response_model=List[Product])
async def get_products(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db)
):
    return ProductService.get_products(db, skip=skip, limit=limit)

# Add API prefix version for frontend consistency - NO AUTHENTICATION REQUIRED
@app.get("/api/products")
async def get_products_api(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db)
):
    products = ProductService.get_products(db, skip=skip, limit=limit)
    result = []
    
    for product in products:
        product_dict = {
            "id": product.id,
            "name": product.name,
            "quantity": product.quantity,
            "price": float(product.price),
            "manufacturing_date": product.manufacturing_date.isoformat() if hasattr(product, 'manufacturing_date') and product.manufacturing_date else "",
            "expiry_date": product.expiry_date.isoformat() if hasattr(product, 'expiry_date') and product.expiry_date else "",
            "days_to_expiry": product.days_to_expiry if hasattr(product, 'days_to_expiry') else 0,
            "perishability": product.perishability if hasattr(product, 'perishability') else 0,
            "dynamic_discount": product.dynamic_discount if hasattr(product, 'dynamic_discount') else 0
        }
        result.append(product_dict)
    
    return result

@app.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: int, db: Session = Depends(get_db)):
    product = ProductService.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@app.get("/api/products/{product_id}", response_model=Product)
async def get_product_api(product_id: int, db: Session = Depends(get_db)):
    product = ProductService.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@app.post("/products", response_model=Product)
async def create_product(
    product_data: ProductCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    # Check if product name already exists
    existing_product = db.query(Product).filter(Product.name == product_data.name).first()
    if existing_product:
        raise HTTPException(status_code=400, detail="Product name already exists")
    
    return ProductService.create_product(db, product_data)

@app.put("/products/{product_id}", response_model=Product)
async def update_product(
    product_id: int,
    product_data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    product = ProductService.update_product(db, product_id, product_data)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@app.delete("/products/{product_id}")
async def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    success = ProductService.delete_product(db, product_id)
    if not success:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}

# Sale endpoints
@app.post("/sales", response_model=SaleResponse)
async def create_sale(
    sale_data: SaleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return SaleService.create_sale(db, sale_data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

# Add API prefix version for frontend
@app.post("/api/sales", response_model=SaleResponse)
async def create_sale_api(
    sale_data: SaleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return SaleService.create_sale(db, sale_data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/sales", response_model=List[SaleResponse])
async def get_sales(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    return SaleService.get_sales(db, skip=skip, limit=limit)

@app.get("/sales/{sale_id}", response_model=SaleResponse)
async def get_sale(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    sale = SaleService.get_sale(db, sale_id)
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    return sale

# Dashboard endpoints
@app.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    return DashboardService.get_dashboard_stats(db)

# Cart simulation endpoint (for frontend)
@app.post("/cart/calculate", response_model=List[CartItemResponse])
async def calculate_cart_items(
    cart_items: List[dict],
    db: Session = Depends(get_db)
):
    """Calculate cart items with dynamic pricing"""
    calculated_items = []
    
    for item in cart_items:
        product_id = item.get("product_id")
        quantity = item.get("quantity", 1)
        
        product = ProductService.get_product(db, product_id)
        if not product:
            continue
            
        if product.quantity < quantity:
            continue
            
        discount = product.dynamic_discount
        unit_price = product.price
        final_price = unit_price * (1 - discount / 100)
        
        calculated_items.append(CartItemResponse(
            product_id=product.id,
            product_name=product.name,
            quantity=quantity,
            unit_price=unit_price,
            discount_percentage=discount,
            final_price=final_price
        ))
    
    return calculated_items

# Health check endpoint
@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "Smart Billing System API is running"}

# Debug endpoint for products
@app.get("/api/debug/products")
async def debug_products(db: Session = Depends(get_db)):
    try:
        from database import Product as DBProduct
        products = db.query(DBProduct).all()
        result = []
        for product in products:
            try:
                # Try to serialize each product individually
                product_dict = {
                    "id": product.id,
                    "name": product.name,
                    "quantity": product.quantity,
                    "price": float(product.price),
                    "manufacturing_date": product.manufacturing_date.isoformat() if hasattr(product, 'manufacturing_date') and product.manufacturing_date else None,
                    "expiry_date": product.expiry_date.isoformat() if hasattr(product, 'expiry_date') and product.expiry_date else None,
                    "days_to_expiry": product.days_to_expiry if hasattr(product, 'days_to_expiry') else None,
                    "perishability": product.perishability if hasattr(product, 'perishability') else None,
                    "dynamic_discount": product.dynamic_discount if hasattr(product, 'dynamic_discount') else 0
                }
                result.append(product_dict)
            except Exception as e:
                result.append({"error": f"Product {product.id}: {str(e)}"})
        
        return {"total": len(result), "products": result}
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
