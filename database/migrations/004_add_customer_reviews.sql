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
