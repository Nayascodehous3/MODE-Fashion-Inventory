-- MODE. Inventory System
-- Database Performance Indexes

-- 1. Category Index
CREATE INDEX IF NOT EXISTS idx_products_category
ON products(category_id);

-- 2. Stock Quantity Index
CREATE INDEX IF NOT EXISTS idx_products_stock
ON products(stock_quantity);

-- 3. Product Name Index
CREATE INDEX IF NOT EXISTS idx_products_name
ON products(product_name);