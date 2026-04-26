package com.authservice.demo.android

import android.app.Application
import com.authservice.demo.android.observability.FirebaseInit
import dagger.hilt.android.HiltAndroidApp

@HiltAndroidApp
class DemoApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        // Initialize Firebase (no-op when observability is disabled or google-services.json absent).
        FirebaseInit.ensureInitialized(this)
    }
}
