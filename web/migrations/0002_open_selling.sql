-- Approved shops sell at once. checked: an admin has looked at the item as it is now.
ALTER TABLE items ADD COLUMN checked INTEGER NOT NULL DEFAULT 0;
CREATE TABLE reports (id TEXT PRIMARY KEY, item_id TEXT NOT NULL REFERENCES items(id), reason TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', open INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL);
CREATE INDEX reports_open ON reports(open, item_id);
