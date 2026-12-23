ALTER TABLE returns ADD COLUMN photos TEXT NOT NULL DEFAULT '[]';
ALTER TABLE reviews ADD COLUMN photos TEXT NOT NULL DEFAULT '[]';
CREATE TABLE chats (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), shop_id TEXT NOT NULL REFERENCES shops(id), last TEXT NOT NULL DEFAULT '', updated INTEGER NOT NULL, user_new INTEGER NOT NULL DEFAULT 0, shop_new INTEGER NOT NULL DEFAULT 0, UNIQUE (user_id, shop_id));
CREATE INDEX chats_shop ON chats(shop_id, updated);
CREATE TABLE messages (n INTEGER PRIMARY KEY, chat_id TEXT NOT NULL REFERENCES chats(id), from_shop INTEGER NOT NULL, body TEXT NOT NULL DEFAULT '', photo TEXT NOT NULL DEFAULT '', item_id TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL);
CREATE INDEX messages_chat ON messages(chat_id, n);
-- k names the thing a notice is about, so ten messages in one chat stay one line.
CREATE TABLE notices (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), k TEXT NOT NULL, title TEXT NOT NULL, url TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, UNIQUE (user_id, k));
CREATE INDEX notices_user ON notices(user_id, created);
CREATE TABLE pushes (endpoint TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL);
CREATE INDEX pushes_user ON pushes(user_id);
-- Made by the Worker itself the first time it is needed. Never sent to a browser.
CREATE TABLE secrets (k TEXT PRIMARY KEY, v TEXT NOT NULL);
-- Fees a shop has handed over, by month. What it owes is always counted from its orders.
CREATE TABLE fee_paid (id TEXT PRIMARY KEY, shop_id TEXT NOT NULL REFERENCES shops(id), month TEXT NOT NULL, amount INTEGER NOT NULL, created INTEGER NOT NULL);
CREATE INDEX fee_paid_shop ON fee_paid(shop_id, month);
