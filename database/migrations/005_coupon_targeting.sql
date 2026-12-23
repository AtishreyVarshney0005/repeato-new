ALTER TABLE coupons
  ADD COLUMN visible_to_customers BOOLEAN NOT NULL DEFAULT TRUE AFTER user_id,
  ADD COLUMN target_audience ENUM('all', 'selected', 'new', 'existing') NOT NULL DEFAULT 'all' AFTER visible_to_customers,
  ADD COLUMN max_total_uses INT UNSIGNED NULL AFTER target_audience,
  ADD COLUMN max_uses_per_customer INT UNSIGNED NOT NULL DEFAULT 1 AFTER max_total_uses,
  ADD COLUMN starts_at DATETIME NULL AFTER max_uses_per_customer,
  ADD COLUMN applicable_categories JSON NULL AFTER max_discount,
  ADD COLUMN applicable_products JSON NULL AFTER applicable_categories;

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

INSERT IGNORE INTO coupon_customers (coupon_id, user_id)
SELECT id, user_id FROM coupons WHERE user_id IS NOT NULL;

UPDATE coupons SET target_audience = 'selected' WHERE user_id IS NOT NULL;

ALTER TABLE coupon_redemptions
  DROP INDEX uq_coupon_user,
  ADD INDEX idx_coupon_redemptions_customer (coupon_id, user_id);
