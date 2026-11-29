import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Faltan las variables de entorno de Supabase");
}

if (import.meta.env.DEV && new URL(supabaseUrl).origin !== "https://nuurxoqgszklismedxda.supabase.co") {
    throw new Error("El ambiente local debe conectarse exclusivamente a Supabase DEV");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export function getEdgeFunctionUrl(functionName) {
    return `${supabaseUrl.replace(/\/+$/, "")}/functions/v1/${functionName}`;
}