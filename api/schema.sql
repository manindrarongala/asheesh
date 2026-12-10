-- PostgreSQL Schema for database: ash
-- Customer & Sales Tables + Seller, Inventory, Purchase & Melting Tables
-- Run in pgAdmin Query Tool or via confirmed SQLAlchemy migration.

-- ==========================================
-- 0. ADMIN / AUTHENTICATION TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'ADMIN',
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    otp_code VARCHAR(10),
    otp_expires_at TIMESTAMPTZ,
    verification_token VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 1. CUSTOMER RELEVANT TABLES
-- ==========================================
CREATE TABLE IF NOT EXISTS customers (
    customer_id SERIAL PRIMARY KEY,
    customer_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    address TEXT
);

CREATE TABLE IF NOT EXISTS customer_orders (
    order_id SERIAL PRIMARY KEY,
    customer_id INT NOT NULL REFERENCES customers(customer_id),
    order_date DATE NOT NULL,
    deadline_date DATE NOT NULL,
    order_status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    total_quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    due_amount NUMERIC(12, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS customer_order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES customer_orders(order_id),
    material_name VARCHAR(120) NOT NULL,
    quantity NUMERIC(12, 2) NOT NULL,
    unit VARCHAR(16) NOT NULL DEFAULT 'KG',
    rate NUMERIC(12, 2) NOT NULL DEFAULT 0,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS customer_payments (
    payment_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES customer_orders(order_id),
    payment_date DATE NOT NULL,
    payment_method VARCHAR(30) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL
);

-- ==========================================
-- 2. SELLER, INVENTORY, PURCHASE & MELTING TABLES
-- ==========================================
CREATE TABLE IF NOT EXISTS scrap_sellers (
    seller_id BIGSERIAL PRIMARY KEY,
    seller_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    location VARCHAR(150)
);

CREATE TABLE IF NOT EXISTS items (
    item_id BIGSERIAL PRIMARY KEY,
    item_name VARCHAR(100) NOT NULL,
    item_type VARCHAR(20) NOT NULL,
    unit VARCHAR(10) NOT NULL DEFAULT 'KG',
    current_stock NUMERIC(12, 3) NOT NULL DEFAULT 0,
    UNIQUE (item_name, item_type)
);

CREATE TABLE IF NOT EXISTS purchases (
    purchase_id BIGSERIAL PRIMARY KEY,
    seller_id BIGINT NOT NULL REFERENCES scrap_sellers(seller_id),
    purchase_date DATE NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS purchase_items (
    purchase_item_id BIGSERIAL PRIMARY KEY,
    purchase_id BIGINT NOT NULL REFERENCES purchases(purchase_id),
    item_id BIGINT NOT NULL REFERENCES items(item_id),
    quantity NUMERIC(12, 3) NOT NULL,
    rate NUMERIC(12, 2) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS purchase_payments (
    payment_id BIGSERIAL PRIMARY KEY,
    purchase_id BIGINT NOT NULL REFERENCES purchases(purchase_id),
    payment_date DATE NOT NULL,
    paid_amount NUMERIC(12, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS melting_batches (
    batch_id BIGSERIAL PRIMARY KEY,
    melting_date DATE NOT NULL,
    description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS melting_inputs (
    input_id BIGSERIAL PRIMARY KEY,
    batch_id BIGINT NOT NULL REFERENCES melting_batches(batch_id),
    item_id BIGINT NOT NULL REFERENCES items(item_id),
    quantity_used NUMERIC(12, 3) NOT NULL
);

CREATE TABLE IF NOT EXISTS melting_outputs (
    output_id BIGSERIAL PRIMARY KEY,
    batch_id BIGINT NOT NULL REFERENCES melting_batches(batch_id),
    item_id BIGINT NOT NULL REFERENCES items(item_id),
    quantity_produced NUMERIC(12, 3) NOT NULL
);
