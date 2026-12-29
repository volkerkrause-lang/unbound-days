-- Dedicated development D1. No diary, notes, or full notebook data.
CREATE TABLE IF NOT EXISTS push_devices (
 user_id TEXT NOT NULL, device_id TEXT NOT NULL, endpoint_hash TEXT NOT NULL UNIQUE,
 subscription_cipher TEXT NOT NULL, preferences_json TEXT NOT NULL,
 enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), updated_at INTEGER NOT NULL,
 PRIMARY KEY(user_id,device_id)
);
CREATE INDEX IF NOT EXISTS push_devices_owner ON push_devices(user_id,enabled);
CREATE TABLE IF NOT EXISTS push_schedules (
 user_id TEXT NOT NULL, reminder_id TEXT NOT NULL, revision INTEGER NOT NULL,
 schedule_json TEXT NOT NULL, title_cipher TEXT NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
 next_due INTEGER, next_day TEXT, updated_at INTEGER NOT NULL,
 PRIMARY KEY(user_id,reminder_id)
);
CREATE INDEX IF NOT EXISTS push_schedule_due ON push_schedules(next_due) WHERE enabled=1 AND next_due IS NOT NULL;
CREATE TABLE IF NOT EXISTS push_deliveries (
 user_id TEXT NOT NULL, reminder_id TEXT NOT NULL, revision INTEGER NOT NULL, occurrence_day TEXT NOT NULL,
 device_id TEXT NOT NULL, due_at INTEGER NOT NULL, available_at INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('queued','claimed','accepted','invalid','failed','suppressed','uncertain')),
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(user_id,reminder_id,revision,occurrence_day,device_id)
);
CREATE INDEX IF NOT EXISTS push_delivery_due ON push_deliveries(available_at) WHERE status='queued';
CREATE INDEX IF NOT EXISTS push_delivery_owner ON push_deliveries(user_id,device_id);

CREATE INDEX IF NOT EXISTS push_delivery_recent ON push_deliveries(user_id,updated_at DESC);
