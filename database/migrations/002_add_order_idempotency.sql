ALTER TABLE orders
  ADD COLUMN idempotency_key CHAR(36) NULL AFTER restaurant_id,
  ADD COLUMN idempotency_hash CHAR(64) NULL AFTER idempotency_key,
  ADD UNIQUE KEY uq_orders_user_idempotency (user_id, idempotency_key);
