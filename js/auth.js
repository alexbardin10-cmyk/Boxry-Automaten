// Wählt den Admin-Login: Supabase (Passwort wird auf dem Server geprüft) oder lokal.
import { useSupabase } from "./supa.js";
import { authLocal } from "./auth-local.js";
import { authSupabase } from "./auth-supabase.js";

export const auth = useSupabase ? authSupabase : { init: async () => {}, ...authLocal };
