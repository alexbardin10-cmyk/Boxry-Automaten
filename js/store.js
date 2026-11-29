// Wählt die Datenschicht: Supabase (gemeinsam für alle), sobald in config.js
// eingetragen, sonst lokal im Browser.
import { useSupabase } from "./supa.js";
import { storeLocal } from "./store-local.js";
import { storeSupabase } from "./store-supabase.js";

export const MAX_PHOTOS_PER_MACHINE = 5;
export const store = useSupabase ? storeSupabase : { mode: "local", init: async () => {}, refresh: async () => {}, ...storeLocal };
