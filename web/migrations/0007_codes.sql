-- Voucher codes a shop hands out. rest cannot go below zero, and each code works once per phone number and once per account.
CREATE TABLE codes (code TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id), value INTEGER NOT NULL CHECK (value > 0), min INTEGER NOT NULL, total INTEGER NOT NULL, rest INTEGER NOT NULL CHECK (rest >= 0),
  till TEXT NOT NULL, shown INTEGER NOT NULL DEFAULT 1, live INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL);
CREATE INDEX codes_shop ON codes(shop_id, created);
ALTER TABLE orders ADD COLUMN promo TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX orders_promo_phone ON orders(promo, phone) WHERE promo != '';
CREATE UNIQUE INDEX orders_promo_user ON orders(promo, user_id) WHERE promo != '' AND user_id IS NOT NULL;
