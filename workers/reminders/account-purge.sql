-- Additive migration. Apply only to the isolated development D1 before
-- enabling reminders. A fence holds until account deletion and token expiry
-- are verified by a future server-side orchestrator.
CREATE TABLE IF NOT EXISTS push_account_fences (
 user_id TEXT PRIMARY KEY NOT NULL,
 fenced_at INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS push_devices_account_fence
 BEFORE INSERT ON push_devices WHEN EXISTS(SELECT 1 FROM push_account_fences WHERE user_id=NEW.user_id)
 BEGIN SELECT RAISE(ABORT,'account fenced'); END;
CREATE TRIGGER IF NOT EXISTS push_schedules_account_fence
 BEFORE INSERT ON push_schedules WHEN EXISTS(SELECT 1 FROM push_account_fences WHERE user_id=NEW.user_id)
 BEGIN SELECT RAISE(ABORT,'account fenced'); END;
CREATE TRIGGER IF NOT EXISTS push_deliveries_account_fence
 BEFORE INSERT ON push_deliveries WHEN EXISTS(SELECT 1 FROM push_account_fences WHERE user_id=NEW.user_id)
 BEGIN SELECT RAISE(ABORT,'account fenced'); END;
