// Preview credentials are publishable. No live workspace is used by this branch's preview.
const preview = process.env.VERCEL_ENV === 'preview' || process.env.VOYAGE_PREVIEW === '1';
export default {env:preview ? {
  NEXT_PUBLIC_SUPABASE_URL: 'https://loljfavwxjpyqpghgpeq.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_JXZ5oAlb-4YBRaLDgkFWEQ_n3wpErgN'
}: {}};
