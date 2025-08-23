from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from .database import Product, Sale, SaleItem, User
from .schemas import ProductCreate, ProductUpdate, SaleCreate
from typing import List, Optional

class DynamicPricingService:
    @staticmethod
    def calculate_dynamic_discount(product: Product) -> float:
        """Calculate dynamic discount based on multiple factors"""
        try:
            # Validate product data
            if product is None:
                return 0.0
                
            current_date = datetime.now()
            expiry_date = product.expiry_date
            
            if expiry_date is None:
                # If expiry_date is not set, calculate it from manufacturing_date and days_to_expiry
                if product.manufacturing_date and product.days_to_expiry:
                    expiry_date = product.manufacturing_date + timedelta(days=product.days_to_expiry)
                else:
                    # If we can't calculate expiry date, return default discount
                    return 0.0
            
            # Calculate days until expiry
            days_to_expiry = (expiry_date - current_date).days
            
            # Factor 1: Days to expiry (0-50% weight)
            if days_to_expiry <= 0:
                expiry_discount = 50  # Expired product - maximum discount
            elif days_to_expiry <= 2:
                expiry_discount = 40
            elif days_to_expiry <= 5:
                expiry_discount = 25
            elif days_to_expiry <= 7:
                expiry_discount = 15
            else:
                expiry_discount = max(0, 10 - days_to_expiry * 0.5)
            
            # Factor 2: Stock levels (0-20% weight)
            quantity = product.quantity if product.quantity is not None else 0
            if quantity > 80:
                stock_discount = 20
            elif quantity > 50:
                stock_discount = 10
            elif quantity > 20:
                stock_discount = 5
            else:
                stock_discount = 0
            
            # Factor 3: Perishability rating (0-20% weight)
            perishability = product.perishability if product.perishability is not None else 0
            perishability_discount = perishability * 2  # Max 20% for highest perishability
            
            # Weighted final discount
            final_discount = (expiry_discount * 0.5 + stock_discount * 0.3 + perishability_discount * 0.2)
            
            return min(50, round(final_discount, 2))  # Cap at 50% maximum discount
        except Exception as e:
            # Log the error for debugging
            print(f"Error calculating discount: {str(e)}")
            return 0.0

class ProductService:
    @staticmethod
    def create_product(db: Session, product_data: ProductCreate) -> Product:
        """Create a new product with dynamic discount calculation"""
        # Parse manufacturing date from string to datetime
        manufacturing_date = datetime.strptime(product_data.manufacturing_date, '%Y-%m-%d')
        
        # Calculate expiry date
        expiry_date = manufacturing_date + timedelta(days=product_data.days_to_expiry)
        
        # Create product
        db_product = Product(
            name=product_data.name,
            quantity=product_data.quantity,
            price=product_data.price,
            manufacturing_date=manufacturing_date,
            days_to_expiry=product_data.days_to_expiry,
            expiry_date=expiry_date,
            perishability=product_data.perishability,
            dynamic_discount=0.0
        )
        
        # Calculate initial dynamic discount
        db_product.dynamic_discount = DynamicPricingService.calculate_dynamic_discount(db_product)
        
        db.add(db_product)
        db.commit()
        db.refresh(db_product)
        return db_product
    
    @staticmethod
    def get_products(db: Session, skip: int = 0, limit: int = 100) -> List[Product]:
        """Get all products with updated dynamic discounts"""
        products = db.query(Product).offset(skip).limit(limit).all()
        
        # Update dynamic discounts
        for product in products:
            product.dynamic_discount = DynamicPricingService.calculate_dynamic_discount(product)
        
        db.commit()
        return products
    
    @staticmethod
    def get_product(db: Session, product_id: int) -> Optional[Product]:
        """Get a specific product"""
        product = db.query(Product).filter(Product.id == product_id).first()
        if product:
            product.dynamic_discount = DynamicPricingService.calculate_dynamic_discount(product)
            db.commit()
        return product
    
    @staticmethod
    def update_product(db: Session, product_id: int, product_data: ProductUpdate) -> Optional[Product]:
        """Update a product"""
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            return None
        
        # Update fields
        if product_data.name is not None:
            product.name = product_data.name
        if product_data.quantity is not None:
            product.quantity = product_data.quantity
        if product_data.price is not None:
            product.price = product_data.price
        if product_data.perishability is not None:
            product.perishability = product_data.perishability
        
        # Recalculate dynamic discount
        product.dynamic_discount = DynamicPricingService.calculate_dynamic_discount(product)
        product.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(product)
        return product
    
    @staticmethod
    def delete_product(db: Session, product_id: int) -> bool:
        """Delete a product"""
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            return False
        
        db.delete(product)
        db.commit()
        return True

class SaleService:
    @staticmethod
    def create_sale(db: Session, sale_data: SaleCreate) -> Sale:
        """Create a new sale with inventory updates"""
        total_amount = 0
        total_savings = 0
        
        # Create sale record
        db_sale = Sale(
            customer_name=sale_data.customer_name,
            total_amount=0,
            total_savings=0
        )
        db.add(db_sale)
        db.flush()  # Get the sale ID
        
        # Process each item
        for item_data in sale_data.items:
            product = db.query(Product).filter(Product.id == item_data.product_id).first()
            if not product or product.quantity < item_data.quantity:
                raise ValueError(f"Insufficient stock for product {product.name if product else 'Unknown'}")
            
            # Calculate pricing
            discount = DynamicPricingService.calculate_dynamic_discount(product)
            unit_price = product.price
            final_price = unit_price * (1 - discount / 100)
            item_total = final_price * item_data.quantity
            savings = (unit_price - final_price) * item_data.quantity
            
            # Create sale item
            sale_item = SaleItem(
                sale_id=db_sale.id,
                product_id=product.id,
                product_name=product.name,
                quantity=item_data.quantity,
                unit_price=unit_price,
                discount_percentage=discount,
                final_price=item_total
            )
            db.add(sale_item)
            
            # Update inventory
            product.quantity -= item_data.quantity
            product.dynamic_discount = DynamicPricingService.calculate_dynamic_discount(product)
            
            total_amount += item_total
            total_savings += savings
        
        # Update sale totals
        db_sale.total_amount = total_amount
        db_sale.total_savings = total_savings
        
        db.commit()
        db.refresh(db_sale)
        return db_sale
    
    @staticmethod
    def get_sales(db: Session, skip: int = 0, limit: int = 100) -> List[Sale]:
        """Get all sales"""
        return db.query(Sale).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_sale(db: Session, sale_id: int) -> Optional[Sale]:
        """Get a specific sale"""
        return db.query(Sale).filter(Sale.id == sale_id).first()

class DashboardService:
    @staticmethod
    def get_dashboard_stats(db: Session) -> dict:
        """Get dashboard statistics"""
        total_products = db.query(Product).count()
        total_sales = db.query(Sale).count()
        
        # Calculate total revenue
        sales = db.query(Sale).all()
        total_revenue = sum(sale.total_amount for sale in sales)
        
        # Count low stock products (quantity <= 10)
        low_stock_products = db.query(Product).filter(Product.quantity <= 10).count()
        
        # Count expiring products (expiry within 7 days)
        seven_days_from_now = datetime.now() + timedelta(days=7)
        expiring_products = db.query(Product).filter(
            Product.expiry_date <= seven_days_from_now,
            Product.quantity > 0
        ).count()
        
        return {
            "total_products": total_products,
            "total_sales": total_sales,
            "total_revenue": total_revenue,
            "low_stock_products": low_stock_products,
            "expiring_products": expiring_products
        }
