-- Additive indexes for the scheduler's global maintenance sweeps.
-- Safe to repeat on an existing isolated reminder projection.
CREATE INDEX IF NOT EXISTS push_delivery_stale_claim ON push_deliveries(updated_at) WHERE status='claimed';
CREATE INDEX IF NOT EXISTS push_delivery_terminal_expiry ON push_deliveries(updated_at) WHERE status NOT IN ('queued','claimed');
