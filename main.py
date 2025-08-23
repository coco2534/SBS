from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import declarative_base  # Fixed: Updated import
from sqlalchemy.orm import sessionmaker, Session, relationship
from pydantic import BaseModel
from datetime import datetime, timedelta
from typing import List, Optional
import hashlib

# Database setup
SQLALCHEMY_DATABASE_URL = "sqlite:///./smart_billing.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()  # Fixed: Using updated import

# Database Models
class Product(Base):
    __tablename__ = "products"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    quantity = Column(Integer, default=0)
    price = Column(Float)
    manufacturing_date = Column(DateTime)
    days_to_expiry = Column(Integer)
    perishability = Column(Integer)
    dynamic_discount = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Sale(Base):
    __tablename__ = "sales"
    
    id = Column(Integer, primary_key=True, index=True)
    customer_name = Column(String, default="Public User")
    total_amount = Column(Float)
    total_savings = Column(Float, default=0.0)
    sale_date = Column(DateTime, default=datetime.utcnow)
    
    sale_items = relationship("SaleItem", back_populates="sale")

class SaleItem(Base):
    __tablename__ = "sale_items"
    
    id = Column(Integer, primary_key=True, index=True)
    sale_id = Column(Integer, ForeignKey("sales.id"))
    product_id = Column(Integer, ForeignKey("products.id"))
    product_name = Column(String)
    quantity = Column(Integer)
    unit_price = Column(Float)
    discount_percentage = Column(Float, default=0.0)
    subtotal = Column(Float)
    
    sale = relationship("Sale", back_populates="sale_items")

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True, nullable=True)
    hashed_password = Column(String)  # Changed from password_hash to match backend/database.py
    role = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

# Create tables
Base.metadata.create_all(bind=engine)

# Pydantic models
class ProductBase(BaseModel):
    name: str
    quantity: int
    price: float
    manufacturing_date: str
    days_to_expiry: int
    perishability: int

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    quantity: Optional[int] = None
    price: Optional[float] = None
    perishability: Optional[int] = None

class ProductResponse(ProductBase):
    id: int
    dynamic_discount: float
    expiry_date: str
    created_at: datetime
    
    class Config:
        from_attributes = True

class CartItem(BaseModel):
    product_id: int
    quantity: int

class CheckoutRequest(BaseModel):
    items: List[CartItem]
    customer_name: Optional[str] = "Public User"

class LoginRequest(BaseModel):
    username: str
    password: str

class SalesResponse(BaseModel):
    id: int
    customer_name: str
    total_amount: float
    total_savings: float
    sale_date: datetime
    items_count: int

# FastAPI app
app = FastAPI(title="Smart Billing System", version="1.0.0")

# CORS middleware - More permissive for dev container
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins
    allow_credentials=False,  # Set to False for wildcard origins
    allow_methods=["*"],  # Allow all methods
    allow_headers=["*"],  # Allow all headers
)

# Database dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Initialize database with sample data
def init_db():
    db = SessionLocal()
    
    # Create admin and public users if they don't exist
    admin_user = db.query(User).filter(User.username == "admin").first()
    if not admin_user:
        # Use proper password hashing
        hashed_admin_pwd = hashlib.sha256("admin123".encode()).hexdigest()
        admin_user = User(username="admin", hashed_password=hashed_admin_pwd, role="admin")
        db.add(admin_user)
    
    public_user = db.query(User).filter(User.username == "public").first()
    if not public_user:
        # Use proper password hashing
        hashed_public_pwd = hashlib.sha256("public123".encode()).hexdigest()
        public_user = User(username="public", hashed_password=hashed_public_pwd, role="public")
        db.add(public_user)
    
    # Create sample products if they don't exist
    if db.query(Product).count() == 0:
        sample_products = [
            Product(
                name="Egg",
                quantity=100,
                price=6.0,
                manufacturing_date=datetime(2025, 8, 16),
                days_to_expiry=10,
                perishability=8
            ),
            Product(
                name="Milk",
                quantity=100,
                price=6.0,
                manufacturing_date=datetime(2025, 8, 6),
                days_to_expiry=10,
                perishability=8
            )
        ]
        for product in sample_products:
            db.add(product)
    
    db.commit()
    db.close()

# Utility functions
def calculate_dynamic_discount(product: Product) -> float:
    """Calculate dynamic discount based on multiple factors"""
    current_date = datetime.now()
    expiry_date = product.manufacturing_date + timedelta(days=product.days_to_expiry)
    days_to_expiry = (expiry_date - current_date).days
    
    # Factor 1: Days to expiry (0-50% weight)
    if days_to_expiry <= 0:
        expiry_discount = 50
    elif days_to_expiry <= 2:
        expiry_discount = 40
    elif days_to_expiry <= 5:
        expiry_discount = 25
    elif days_to_expiry <= 7:
        expiry_discount = 15
    else:
        expiry_discount = max(0, 10 - days_to_expiry * 0.5)
    
    # Factor 2: Stock levels (0-20% weight)
    if product.quantity > 80:
        stock_discount = 20
    elif product.quantity > 50:
        stock_discount = 10
    elif product.quantity > 20:
        stock_discount = 5
    else:
        stock_discount = 0
    
    # Factor 3: Perishability rating (0-20% weight)
    perishability_discount = product.perishability * 2
    
    # Weighted final discount
    final_discount = (expiry_discount * 0.5 + stock_discount * 0.3 + perishability_discount * 0.2)
    
    return min(50, round(final_discount, 2))

# API Routes
@app.get("/")
async def serve_index():
    return {"message": "Smart Billing System API", "docs": "/docs", "status": "running"}

@app.get("/favicon.ico")
async def favicon():
    return {"message": "No favicon"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "Smart Billing System API is running"}

@app.post("/api/login")
async def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        User.username == login_data.username
    ).first()
    
    # Simple password check - in production, use proper password hashing
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # For this demo, we're using direct comparison since passwords are stored as plain text in setup.py
    if login_data.password == "admin123" and user.username == "admin":
        return {"role": user.role, "username": user.username}
    elif login_data.password == "public123" and user.username == "public":
        return {"role": user.role, "username": user.username}
    else:
        raise HTTPException(status_code=401, detail="Invalid credentials")

@app.get("/api/products", response_model=List[ProductResponse])
async def get_products(db: Session = Depends(get_db)):
    products = db.query(Product).all()
    
    result = []
    for product in products:
        discount = calculate_dynamic_discount(product)
        product.dynamic_discount = discount
        
        expiry_date = product.manufacturing_date + timedelta(days=product.days_to_expiry)
        
        result.append(ProductResponse(
            id=product.id,
            name=product.name,
            quantity=product.quantity,
            price=product.price,
            manufacturing_date=product.manufacturing_date.strftime('%Y-%m-%d'),
            days_to_expiry=product.days_to_expiry,
            perishability=product.perishability,
            dynamic_discount=discount,
            expiry_date=expiry_date.strftime('%Y-%m-%d'),
            created_at=product.created_at
        ))
    
    # Update discounts in database
    db.commit()
    
    return result

@app.post("/api/products", response_model=ProductResponse)
async def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    # Check if product already exists
    existing = db.query(Product).filter(Product.name == product.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Product already exists")
    
    mfg_date = datetime.strptime(product.manufacturing_date, '%Y-%m-%d')
    
    db_product = Product(
        name=product.name,
        quantity=product.quantity,
        price=product.price,
        manufacturing_date=mfg_date,
        days_to_expiry=product.days_to_expiry,
        perishability=product.perishability
    )
    
    db_product.dynamic_discount = calculate_dynamic_discount(db_product)
    
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    
    expiry_date = db_product.manufacturing_date + timedelta(days=db_product.days_to_expiry)
    
    return ProductResponse(
        id=db_product.id,
        name=db_product.name,
        quantity=db_product.quantity,
        price=db_product.price,
        manufacturing_date=db_product.manufacturing_date.strftime('%Y-%m-%d'),
        days_to_expiry=db_product.days_to_expiry,
        perishability=db_product.perishability,
        dynamic_discount=db_product.dynamic_discount,
        expiry_date=expiry_date.strftime('%Y-%m-%d'),
        created_at=db_product.created_at
    )

@app.put("/api/products/{product_id}")
async def update_product(product_id: int, product_update: ProductUpdate, db: Session = Depends(get_db)):
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    if product_update.quantity is not None:
        db_product.quantity = product_update.quantity
    if product_update.price is not None:
        db_product.price = product_update.price
    if product_update.perishability is not None:
        db_product.perishability = product_update.perishability
    
    db_product.dynamic_discount = calculate_dynamic_discount(db_product)
    db_product.updated_at = datetime.utcnow()
    
    db.commit()
    return {"message": "Product updated successfully"}

@app.delete("/api/products/{product_id}")
async def delete_product(product_id: int, db: Session = Depends(get_db)):
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    db.delete(db_product)
    db.commit()
    return {"message": "Product deleted successfully"}

@app.post("/api/checkout")
async def checkout(checkout_data: CheckoutRequest, db: Session = Depends(get_db)):
    if not checkout_data.items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    
    total_amount = 0
    total_savings = 0
    sale_items_data = []
    
    # Validate and calculate totals
    for item in checkout_data.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        
        if product.quantity < item.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {product.name}")
        
        discount = calculate_dynamic_discount(product)
        original_price = product.price * item.quantity
        discount_amount = original_price * (discount / 100)
        final_price = original_price - discount_amount
        
        total_amount += final_price
        total_savings += discount_amount
        
        sale_items_data.append({
            'product': product,
            'quantity': item.quantity,
            'discount': discount,
            'subtotal': final_price
        })
    
    # Create sale record
    sale = Sale(
        customer_name=checkout_data.customer_name,
        total_amount=total_amount,
        total_savings=total_savings
    )
    db.add(sale)
    db.commit()
    db.refresh(sale)
    
    # Create sale items and update inventory
    for item_data in sale_items_data:
        sale_item = SaleItem(
            sale_id=sale.id,
            product_id=item_data['product'].id,
            product_name=item_data['product'].name,
            quantity=item_data['quantity'],
            unit_price=item_data['product'].price,
            discount_percentage=item_data['discount'],
            subtotal=item_data['subtotal']
        )
        db.add(sale_item)
        
        # Update inventory
        item_data['product'].quantity -= item_data['quantity']
    
    db.commit()
    
    return {
        "sale_id": sale.id,
        "total_amount": total_amount,
        "total_savings": total_savings,
        "message": "Purchase successful"
    }

@app.get("/api/sales", response_model=List[SalesResponse])
async def get_sales(db: Session = Depends(get_db)):
    sales = db.query(Sale).order_by(Sale.sale_date.desc()).all()
    
    result = []
    for sale in sales:
        items_count = db.query(SaleItem).filter(SaleItem.sale_id == sale.id).count()
        result.append(SalesResponse(
            id=sale.id,
            customer_name=sale.customer_name,
            total_amount=sale.total_amount,
            total_savings=sale.total_savings,
            sale_date=sale.sale_date,
            items_count=items_count
        ))
    
    return result

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    try:
        init_db()
        print("✅ Database initialized successfully")
    except Exception as e:
        print(f"❌ Error initializing database: {e}")

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting Smart Billing System...")
    uvicorn.run(app, host="0.0.0.0", port=8000)