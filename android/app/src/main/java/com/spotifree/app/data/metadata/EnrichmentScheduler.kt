package com.spotifree.app.data.metadata

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

/** Schedules [MetadataEnrichmentWorker] runs, always gated on a network being available. */
object EnrichmentScheduler {

    private const val ONE_TIME_WORK_NAME = "metadata_enrichment_now"
    private const val PERIODIC_WORK_NAME = "metadata_enrichment_periodic"

    private val networkConstraints = Constraints.Builder()
        .setRequiredNetworkType(NetworkType.CONNECTED)
        .build()

    /** Call right after a library scan finds new/unenriched songs. */
    fun runSoon(context: Context) {
        val request = OneTimeWorkRequestBuilder<MetadataEnrichmentWorker>()
            .setConstraints(networkConstraints)
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
            .build()
        WorkManager.getInstance(context)
            .enqueueUniqueWork(ONE_TIME_WORK_NAME, ExistingWorkPolicy.KEEP, request)
    }

    /** Backstop so songs added while the app was closed still get enriched eventually. */
    fun ensurePeriodicWork(context: Context) {
        val request = PeriodicWorkRequestBuilder<MetadataEnrichmentWorker>(6, TimeUnit.HOURS)
            .setConstraints(networkConstraints)
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
            .build()
        WorkManager.getInstance(context)
            .enqueueUniquePeriodicWork(PERIODIC_WORK_NAME, ExistingPeriodicWorkPolicy.KEEP, request)
    }
}
