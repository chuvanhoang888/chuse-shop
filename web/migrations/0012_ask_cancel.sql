-- The buyer asks to cancel while the shop is packing. ask: '' never asked, 'ask' waiting for the shop, 'no' refused.
ALTER TABLE orders ADD COLUMN ask TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN ask_why TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN ask_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN ask_answer TEXT NOT NULL DEFAULT '';
