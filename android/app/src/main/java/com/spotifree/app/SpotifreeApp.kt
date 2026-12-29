package com.spotifree.app

import android.app.Application
import com.spotifree.app.data.metadata.EnrichmentScheduler
import com.spotifree.app.di.AppContainer

class SpotifreeApp : Application() {
    override fun onCreate() {
        super.onCreate()
        AppContainer.init(this)
        EnrichmentScheduler.ensurePeriodicWork(this)
    }
}
