from pydantic import BaseModel, ConfigDict
from pydantic.networks import EmailStr
from typing import List, Optional
from datetime import datetime, date, timedelta

# User schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr
    role: str = "public"

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class User(UserBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

# Product schemas
class ProductBase(BaseModel):
    name: str
    quantity: int
    price: float
    manufacturing_date: str
    days_to_expiry: int
    perishability: int

class ProductCreate(ProductBase):
    @property
    def expiry_date(self) -> datetime:
        """Calculate expiry date from manufacturing date and days to expiry"""
        mfg_date = datetime.strptime(self.manufacturing_date, '%Y-%m-%d')
        return mfg_date + timedelta(days=self.days_to_expiry)

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    quantity: Optional[int] = None
    price: Optional[float] = None
    perishability: Optional[int] = None

class Product(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    name: str
    quantity: int
    price: float
    manufacturing_date: str  # This will be automatically converted from datetime
    expiry_date: str        # This will be automatically converted from datetime
    days_to_expiry: int
    perishability: int
    dynamic_discount: float = 0.0
    
    @classmethod
    def model_validate(cls, obj):
        # Convert datetime objects to ISO format strings
        if hasattr(obj, 'manufacturing_date') and isinstance(obj.manufacturing_date, (datetime, date)):
            obj.manufacturing_date = obj.manufacturing_date.isoformat()
        if hasattr(obj, 'expiry_date') and isinstance(obj.expiry_date, (datetime, date)):
            obj.expiry_date = obj.expiry_date.isoformat()
        return super().model_validate(obj)

# Cart schemas
class CartItem(BaseModel):
    product_id: int
    quantity: int

class CartItemResponse(BaseModel):
    product_id: int
    product_name: str
    quantity: int
    unit_price: float
    discount_percentage: float
    final_price: float

# Sale schemas
class SaleItemCreate(BaseModel):
    product_id: int
    quantity: int

class SaleCreate(BaseModel):
    customer_name: str
    items: List[SaleItemCreate]

class SaleItemResponse(BaseModel):
    id: int
    product_name: str
    quantity: int
    unit_price: float
    discount_percentage: float
    final_price: float
    
    class Config:
        from_attributes = True

class SaleResponse(BaseModel):
    id: int
    customer_name: str
    total_amount: float
    total_savings: float
    sale_date: datetime
    items: List[SaleItemResponse]
    
    class Config:
        from_attributes = True

# Dashboard schemas
class DashboardStats(BaseModel):
    total_products: int
    total_sales: int
    total_revenue: float
    low_stock_products: int
    expiring_products: int
