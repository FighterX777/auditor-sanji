-- Migration: Add full report data columns to inspections table
-- Run this in Supabase SQL Editor if you already have an inspections table

-- Add new columns for storing full report data
ALTER TABLE inspections 
ADD COLUMN IF NOT EXISTS report_data JSONB,
ADD COLUMN IF NOT EXISTS business_data JSONB,
ADD COLUMN IF NOT EXISTS steps_data JSONB;

-- Verify the migration
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'inspections';
