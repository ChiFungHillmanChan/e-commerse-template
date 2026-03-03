#!/bin/bash
npx supabase gen types typescript --local > src/lib/supabase/types.ts
echo "Types generated successfully"
