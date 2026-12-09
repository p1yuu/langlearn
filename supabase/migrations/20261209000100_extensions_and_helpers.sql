-- Migration: 20261209000100_extensions_and_helpers.sql
-- Purpose: Enable required extensions, timestamp triggers, and new-user bootstrap trigger.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;
