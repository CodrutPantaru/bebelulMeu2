package com.bebelulmeu.app.data

import io.github.jan.supabase.createSupabaseClient
import io.github.jan.supabase.gotrue.Auth
import io.github.jan.supabase.postgrest.Postgrest
import io.github.jan.supabase.realtime.Realtime
import io.github.jan.supabase.storage.Storage

object SupabaseClient {
    
    private const val SUPABASE_URL = "https://onpmkgcrxyfkwpkdqxep.supabase.co"
    private const val SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ucG1rZ2NyeHlma3dwa2RxeGVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyMjY3MDYsImV4cCI6MjA4MjgwMjcwNn0.J9ajU7qKb7TSp4WFp63tvHAsopbrizPJExyaOiJS6RQ"
    
    lateinit var client: io.github.jan.supabase.SupabaseClient
        private set
    
    fun initialize() {
        client = createSupabaseClient(
            supabaseUrl = SUPABASE_URL,
            supabaseKey = SUPABASE_ANON_KEY
        ) {
            install(Auth)
            install(Postgrest)
            install(Realtime)
            install(Storage)
        }
    }
}
