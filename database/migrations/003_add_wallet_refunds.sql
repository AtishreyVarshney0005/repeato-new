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
