-- Who an item is for: 'gai', 'trai', or empty for both.
ALTER TABLE items ADD COLUMN kid TEXT NOT NULL DEFAULT '';
