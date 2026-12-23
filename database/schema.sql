CREATE DATABASE IF NOT EXISTS repeato
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
USE repeato;

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer', 'restaurant', 'admin') NOT NULL DEFAULT 'customer',
  status ENUM('active', 'blocked') NOT NULL DEFAULT 'active',
  wallet DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role_status (role, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS restaurants (
  id CHAR(36) NOT NULL PRIMARY KEY,
  owner_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  type VARCHAR(60) NOT NULL,
  cuisine VARCHAR(200) NOT NULL DEFAULT '',
  area VARCHAR(120) NOT NULL,
  city VARCHAR(120) NOT NULL,
  rating DECIMAL(3,2) NOT NULL DEFAULT 0,
  rating_count INT UNSIGNED NOT NULL DEFAULT 0,
  emoji VARCHAR(20) NOT NULL DEFAULT '🍽️',
  cover VARCHAR(200) NOT NULL DEFAULT '',
  cost_for_two DECIMAL(10,2) NOT NULL DEFAULT 0,
  eta VARCHAR(40) NOT NULL DEFAULT '',
  status ENUM('pending', 'active', 'suspended') NOT NULL DEFAULT 'pending',
  phone VARCHAR(30) NOT NULL,
  address VARCHAR(500) NOT NULL,
  settings JSON NOT NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_restaurants_owner FOREIGN KEY (owner_id) REFERENCES users(id),
  INDEX idx_restaurants_status_city (status, city),
  INDEX idx_restaurants_owner (owner_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS menu_items (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  category VARCHAR(80) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  emoji VARCHAR(20) NOT NULL DEFAULT '🍽️',
  description VARCHAR(1000) NOT NULL DEFAULT '',
  image MEDIUMTEXT NULL,
  veg BOOLEAN NOT NULL DEFAULT TRUE,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  bestseller BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_menu_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id),
  INDEX idx_menu_restaurant_available (restaurant_id, available),
  CONSTRAINT chk_menu_price CHECK (price >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_addresses (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  label VARCHAR(60) NOT NULL,
  address VARCHAR(500) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_addresses_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coupons (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  restaurant_id CHAR(36) NULL,
  user_id CHAR(36) NULL,
  visible_to_customers BOOLEAN NOT NULL DEFAULT TRUE,
  target_audience ENUM('all', 'selected', 'new', 'existing') NOT NULL DEFAULT 'all',
  max_total_uses INT UNSIGNED NULL,
  max_uses_per_customer INT UNSIGNED NOT NULL DEFAULT 1,
  starts_at DATETIME NULL,
  discount_type ENUM('flat', 'percent') NOT NULL,
  value DECIMAL(10,2) NOT NULL,
  min_order DECIMAL(10,2) NOT NULL DEFAULT 0,
  max_discount DECIMAL(10,2) NULL,
  applicable_categories JSON NULL,
  applicable_products JSON NULL,
  expires_at DATETIME NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_coupons_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE SET NULL,
  CONSTRAINT fk_coupons_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_coupons_active_expiry (active, expires_at),
  CONSTRAINT chk_coupon_value CHECK (value >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coupon_customers (
  coupon_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  PRIMARY KEY (coupon_id, user_id),
  CONSTRAINT fk_coupon_customers_coupon FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
  CONSTRAINT fk_coupon_customers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_coupon_customers_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coupon_restaurants (
  coupon_id CHAR(36) NOT NULL,
  restaurant_id CHAR(36) NOT NULL,
  PRIMARY KEY (coupon_id, restaurant_id),
  CONSTRAINT fk_coupon_restaurants_coupon FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
  CONSTRAINT fk_coupon_restaurants_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  INDEX idx_coupon_restaurants_restaurant (restaurant_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS campaigns (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  type VARCHAR(40) NOT NULL,
  description VARCHAR(1000) NOT NULL DEFAULT '',
  coupon_id CHAR(36) NULL,
  audience VARCHAR(40) NOT NULL DEFAULT 'all',
  starts_at DATETIME NULL,
  ends_at DATETIME NULL,
  status ENUM('scheduled', 'active', 'paused', 'ended') NOT NULL DEFAULT 'active',
  reach INT UNSIGNED NOT NULL DEFAULT 0,
  redeemed INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_campaigns_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id),
  CONSTRAINT fk_campaigns_coupon FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE SET NULL,
  INDEX idx_campaigns_restaurant_status (restaurant_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(32) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  restaurant_id CHAR(36) NOT NULL,
  idempotency_key CHAR(36) NULL,
  idempotency_hash CHAR(64) NULL,
  mode ENUM('dine-in', 'delivery', 'takeaway') NOT NULL,
  table_number VARCHAR(30) NULL,
  delivery_address VARCHAR(500) NULL,
  note VARCHAR(1000) NULL,
  status ENUM('placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled') NOT NULL DEFAULT 'placed',
  payment_method ENUM('upi', 'card', 'netbanking', 'wallet', 'cash') NOT NULL,
  payment_status ENUM('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
  transaction_id VARCHAR(120) NULL,
  item_total DECIMAL(12,2) NOT NULL,
  coupon_id CHAR(36) NULL,
  coupon_discount DECIMAL(12,2) NOT NULL DEFAULT 0,
  service_charge DECIMAL(12,2) NOT NULL DEFAULT 0,
  packaging DECIMAL(12,2) NOT NULL DEFAULT 0,
  delivery_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
  gst DECIMAL(12,2) NOT NULL DEFAULT 0,
  gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
  platform_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
  coins_redeemed INT UNSIGNED NOT NULL DEFAULT 0,
  wallet_used DECIMAL(12,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL,
  payable DECIMAL(12,2) NOT NULL,
  rewards JSON NOT NULL,
  rating TINYINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_orders_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id),
  CONSTRAINT fk_orders_coupon FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE SET NULL,
  INDEX idx_orders_customer_date (user_id, created_at),
  UNIQUE KEY uq_orders_user_idempotency (user_id, idempotency_key),
  INDEX idx_orders_restaurant_status (restaurant_id, status, created_at),
  INDEX idx_orders_status (status),
  CONSTRAINT chk_order_amounts CHECK (item_total >= 0 AND total >= 0 AND payable >= 0),
  CONSTRAINT chk_order_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS wallet_refunds (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id VARCHAR(32) NOT NULL UNIQUE,
  user_id CHAR(36) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  status ENUM('pending', 'successful') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  credited_at TIMESTAMP NULL,
  CONSTRAINT fk_wallet_refunds_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_wallet_refunds_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_wallet_refunds_status_date (status, created_at),
  CONSTRAINT chk_wallet_refunds_amount CHECK (amount > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id VARCHAR(32) NOT NULL,
  menu_item_id CHAR(36) NULL,
  name VARCHAR(160) NOT NULL,
  emoji VARCHAR(20) NOT NULL DEFAULT '🍽️',
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  veg BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_menu FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE SET NULL,
  INDEX idx_order_items_order (order_id),
  CONSTRAINT chk_order_item_quantity CHECK (quantity > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS restaurant_reviews (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id VARCHAR(32) NOT NULL UNIQUE,
  customer_id CHAR(36) NOT NULL,
  restaurant_id CHAR(36) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  feedback VARCHAR(2000) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_restaurant_reviews_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_restaurant_reviews_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_restaurant_reviews_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  INDEX idx_restaurant_reviews_target_date (restaurant_id, created_at),
  INDEX idx_restaurant_reviews_customer_date (customer_id, created_at),
  CONSTRAINT chk_restaurant_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS platform_reviews (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id VARCHAR(32) NOT NULL UNIQUE,
  customer_id CHAR(36) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  feedback VARCHAR(2000) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_platform_reviews_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_platform_reviews_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_platform_reviews_customer_date (customer_id, created_at),
  CONSTRAINT chk_platform_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS food_reviews (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id VARCHAR(32) NOT NULL,
  order_item_id CHAR(36) NOT NULL UNIQUE,
  customer_id CHAR(36) NOT NULL,
  restaurant_id CHAR(36) NOT NULL,
  menu_item_id CHAR(36) NULL,
  product_name VARCHAR(160) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  feedback VARCHAR(2000) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_food_reviews_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_food_reviews_order_item FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE,
  CONSTRAINT fk_food_reviews_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_food_reviews_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  UNIQUE KEY uq_food_reviews_order_product (order_id, menu_item_id),
  INDEX idx_food_reviews_menu_item_date (menu_item_id, created_at),
  INDEX idx_food_reviews_restaurant_date (restaurant_id, created_at),
  CONSTRAINT chk_food_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

INSERT IGNORE INTO restaurant_reviews
  (id, order_id, customer_id, restaurant_id, rating, feedback, created_at)
SELECT UUID(), id, user_id, restaurant_id, rating, '', created_at
FROM orders
WHERE rating IS NOT NULL;

CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  coupon_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  order_id VARCHAR(32) NOT NULL UNIQUE,
  redeemed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_redemptions_coupon FOREIGN KEY (coupon_id) REFERENCES coupons(id),
  CONSTRAINT fk_redemptions_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_redemptions_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  INDEX idx_coupon_redemptions_customer (coupon_id, user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS loyalty_accounts (
  user_id CHAR(36) NOT NULL,
  restaurant_id CHAR(36) NOT NULL,
  coins INT NOT NULL DEFAULT 0,
  visits INT UNSIGNED NOT NULL DEFAULT 0,
  stamps INT UNSIGNED NOT NULL DEFAULT 0,
  lifetime_spend DECIMAL(12,2) NOT NULL DEFAULT 0,
  last_visit DATETIME NULL,
  PRIMARY KEY (user_id, restaurant_id),
  CONSTRAINT fk_loyalty_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_loyalty_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  CONSTRAINT chk_loyalty_coins CHECK (coins >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(200) NOT NULL,
  body VARCHAR(1000) NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user_date (user_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
  id CHAR(36) NOT NULL PRIMARY KEY,
  actor_id CHAR(36) NULL,
  action VARCHAR(120) NOT NULL,
  target VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_audit_date (created_at),
  INDEX idx_audit_actor (actor_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS platform_settings (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  settings JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO platform_settings (id, settings)
VALUES ('main', JSON_OBJECT(
  'commissionPct', 8,
  'platformFee', 5,
  'coinValue', 1,
  'onlineCashbackPct', 5,
  'onlineCashbackCap', 50,
  'welcomeWallet', 100,
  'tiers', JSON_ARRAY(
    JSON_OBJECT('name', 'Bronze', 'minVisits', 0, 'multiplier', 1),
    JSON_OBJECT('name', 'Silver', 'minVisits', 3, 'multiplier', 1.25),
    JSON_OBJECT('name', 'Gold', 'minVisits', 10, 'multiplier', 1.5)
  )
))
ON DUPLICATE KEY UPDATE id = id;
