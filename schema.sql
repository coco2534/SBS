-- Smart Billing System Database Schema

-- Products/Inventory table
CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(255) NOT NULL UNIQUE,
    quantity INTEGER NOT NULL DEFAULT 0,
    price DECIMAL(10, 2) NOT NULL,
    manufacturing_date DATE NOT NULL,
    days_to_expiry INTEGER NOT NULL,
    perishability INTEGER NOT NULL CHECK (perishability BETWEEN 1 AND 10),
    dynamic_discount DECIMAL(5, 2) DEFAULT 0.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sales table
CREATE TABLE sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name VARCHAR(255) DEFAULT 'Public User',
    total_amount DECIMAL(10, 2) NOT NULL,
    total_savings DECIMAL(10, 2) DEFAULT 0.0,
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sale items table (for detailed breakdown)
CREATE TABLE sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    discount_percentage DECIMAL(5, 2) DEFAULT 0.0,
    subtotal DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales (id),
    FOREIGN KEY (product_id) REFERENCES products (id)
);

-- Users table for authentication
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'public')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default users
INSERT INTO users (username, password_hash, role) VALUES 
('admin', 'ADMIN', 'admin'),
('public', 'PUBLIC', 'public');

-- Insert sample products
INSERT INTO products (name, quantity, price, manufacturing_date, days_to_expiry, perishability) VALUES 
('Egg', 100, 6.0, '2025-08-16', 10, 8),
('Milk', 100, 6.0, '2025-08-06', 10, 8);

-- Create indexes for better performance
CREATE INDEX idx_products_name ON products (name);
CREATE INDEX idx_sales_date ON sales (sale_date);
CREATE INDEX idx_sale_items_sale_id ON sale_items (sale_id);