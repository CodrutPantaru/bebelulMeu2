package com.bebelulmeu.app

import android.app.Application
import com.bebelulmeu.app.data.SupabaseClient

class BebelulMeuApp : Application() {
    override fun onCreate() {
        super.onCreate()
        
        // Initialize Supabase
        SupabaseClient.initialize()
    }
}
