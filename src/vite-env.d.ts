/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_API_URL: string
  readonly VITE_SITE_URL?: string
  readonly VITE_DEV_SERVER_PORT?: string
  readonly VITE_DEV_SERVER_HOST?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
