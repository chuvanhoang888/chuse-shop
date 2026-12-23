-- How many times the shop was reminded about an order it has not accepted: 0, 1 or 2.
ALTER TABLE orders ADD COLUMN nudged INTEGER NOT NULL DEFAULT 0;
