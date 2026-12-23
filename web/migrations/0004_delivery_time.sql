-- prep: 0 means in stock, otherwise the days a shop needs to get the item in before it can ship.
ALTER TABLE items ADD COLUMN prep INTEGER NOT NULL DEFAULT 0;
ALTER TABLE shops ADD COLUMN deliver TEXT NOT NULL DEFAULT '{}';
-- Copied onto the order, so a later change of settings never moves a promise already made.
ALTER TABLE orders ADD COLUMN prep INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN eta_from INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN eta_to INTEGER NOT NULL DEFAULT 0;
