-- Migration: Create user_roles table and JWT custom claims hook
-- Role-based access control for admin vs customer users

CREATE TABLE user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role varchar(50) NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'customer')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_user_roles_role ON user_roles(role);

CREATE TRIGGER set_user_roles_updated_at
  BEFORE UPDATE ON user_roles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Custom access token hook function
-- This function adds the user's role as a custom claim to the JWT.
-- To activate: go to Supabase Dashboard > Authentication > Hooks
-- and set the "Custom Access Token" hook to this function.
CREATE OR REPLACE FUNCTION custom_access_token_hook(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  claims jsonb;
  user_role text;
BEGIN
  -- Fetch the user's role from user_roles table
  SELECT role INTO user_role
  FROM user_roles
  WHERE user_id = (event->>'user_id')::uuid;

  -- Default to 'customer' if no role is found
  IF user_role IS NULL THEN
    user_role := 'customer';
  END IF;

  -- Get existing claims
  claims := event->'claims';

  -- Set the custom claim for user_role
  claims := jsonb_set(claims, '{user_role}', to_jsonb(user_role));

  -- Update the event with modified claims
  event := jsonb_set(event, '{claims}', claims);

  RETURN event;
END;
$$;

-- Grant necessary permissions for the hook to function
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT SELECT ON TABLE user_roles TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION custom_access_token_hook TO supabase_auth_admin;

-- Revoke function execution from public for security
REVOKE EXECUTE ON FUNCTION custom_access_token_hook FROM authenticated, anon, public;
