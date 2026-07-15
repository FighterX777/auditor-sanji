# Supabase Setup Guide

## Problem
Inspections are not being saved because the Supabase configuration is incomplete.

## Solution Steps

### 1. Get Your Supabase Credentials

1. Go to your Supabase project: https://supabase.com/dashboard/project/ziiobmstgmbtdgivzzxp
2. Click on **Settings** (gear icon in sidebar)
3. Click on **API** section
4. Copy the following:
   - **Project URL** (should be: `https://ziiobmstgmbtdgivzzxp.supabase.co`)
   - **anon/public key** (looks like: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`)

### 2. Update .env.local File

Replace `YOUR_SUPABASE_ANON_KEY_HERE` in your `.env.local` file with the actual anon key:

```env
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_ACTUAL_KEY_HERE
```

### 3. Create Database Tables

Run this SQL in your Supabase SQL Editor (Dashboard > SQL Editor):

```sql
-- Create users table
CREATE TABLE IF NOT EXISTS users (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create inspections table
CREATE TABLE IF NOT EXISTS inspections (
  id TEXT PRIMARY KEY,
  date TIMESTAMP WITH TIME ZONE NOT NULL,
  business_name TEXT NOT NULL,
  location TEXT NOT NULL,
  score INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Pass', 'Fail', 'Warning')),
  user_email TEXT NOT NULL REFERENCES users(email) ON DELETE CASCADE,
  report_data JSONB,
  business_data JSONB,
  steps_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_inspections_user_email ON inspections(user_email);
CREATE INDEX IF NOT EXISTS idx_inspections_date ON inspections(date DESC);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspections ENABLE ROW LEVEL SECURITY;

-- Create policies (allow all for now - adjust for production)
CREATE POLICY "Allow all operations on users" ON users FOR ALL USING (true);
CREATE POLICY "Allow all operations on inspections" ON inspections FOR ALL USING (true);
```

### 4. Restart Your Dev Server

```bash
npm run dev
```

## Testing

1. Create a new account in the app
2. Complete an inspection
3. Check the browser console for logs:
   - ✅ "Inspection saved to Supabase successfully" = Working!
   - ❌ Any errors = Check the error message

4. Verify in Supabase dashboard:
   - Go to Table Editor
   - Check `inspections` table for your saved records

## Common Issues

### "Failed to save inspection: relation 'inspections' does not exist"
- Run the SQL from Step 3 to create tables

### "Invalid API key"
- Verify you copied the **anon/public** key, not the service_role key
- Make sure there are no extra spaces in .env.local

### "Failed to save inspection: new row violates foreign key constraint"
- The user must exist in the `users` table first
- Try logging out and logging back in
