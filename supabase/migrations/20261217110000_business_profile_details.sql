ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS business_type TEXT,
  ADD COLUMN IF NOT EXISTS year_established INTEGER
    CHECK (year_established IS NULL OR year_established BETWEEN 1900 AND 2100),
  ADD COLUMN IF NOT EXISTS udyam_registration_number TEXT,
  ADD COLUMN IF NOT EXISTS gstin TEXT,
  ADD COLUMN IF NOT EXISTS website TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS pin_code TEXT
    CHECK (pin_code IS NULL OR pin_code ~ '^[0-9]{6}$'),
  ADD COLUMN IF NOT EXISTS full_address TEXT,
  ADD COLUMN IF NOT EXISTS business_category TEXT,
  ADD COLUMN IF NOT EXISTS services_offered TEXT,
  ADD COLUMN IF NOT EXISTS product_keywords TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS annual_turnover_range TEXT,
  ADD COLUMN IF NOT EXISTS employee_count_range TEXT,
  ADD COLUMN IF NOT EXISTS custom_certifications TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
