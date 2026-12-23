-- Products a signed-in buyer saved. Without an account they stay on the device.
CREATE TABLE likes (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE, created INTEGER NOT NULL, PRIMARY KEY (user_id, item_id));
