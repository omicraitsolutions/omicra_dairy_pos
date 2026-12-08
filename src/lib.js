import { createClient } from '@supabase/supabase-js'
// VITE_SUPABASE_SCHEMA = "public" for a client's own Supabase project,
// "dairy_pos" on the shared Omicra database (see .env.example).
export const SCHEMA = import.meta.env.VITE_SUPABASE_SCHEMA || 'public'
export const sb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, { db: { schema: SCHEMA } })
// Storage bucket for product photos ("product-images", or "dairy-product-images" on the shared database).
export const PRODUCT_BUCKET = (import.meta.env.VITE_STORAGE_PREFIX || '') + 'product-images'
// Quantities are stored in the smallest unit: ml, g or pieces.
export const FACTOR = { L: 1000, kg: 1000, pc: 1 }
export const QUICK = {
  L: [250, 500, 1000, 3000, 5000, 10000],
  kg: [100, 250, 500, 1000, 2000, 5000],
  pc: [1, 2, 5, 10],
}
export const price = (p, q) => Math.round((q / (p.base_qty * FACTOR[p.base_unit])) * p.base_price * 100) / 100
export const fmtQ = (u, q) => u === 'pc' ? `${q} pc` : q >= 1000 ? `${+(q / 1000).toFixed(3)} ${u}` : `${q} ${u === 'L' ? 'ml' : 'g'}`
export const quickLabel = (u, q) => u === 'pc' ? `+${q}` : `+${fmtQ(u, q)}`
export const inr = n => '₹' + (+n).toLocaleString('en-IN', { maximumFractionDigits: 2 })
