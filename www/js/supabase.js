
import { createClient } from "@supabase/supabase-js";

// Get our credentials from the environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check that our credentials exist
if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase credentials are missing. Check your .env file.");
}

// Create the Supabase client
export const supabase = createClient(
    supabaseUrl,
    supabaseKey
);
