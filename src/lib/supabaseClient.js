import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://hobhkseplhceamxqwckw.supabase.co";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_PW01uzfwIpwsizJskBLSDQ_q3-yXKWt";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);