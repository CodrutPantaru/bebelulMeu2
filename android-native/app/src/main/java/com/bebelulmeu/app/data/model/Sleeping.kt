package com.bebelulmeu.app.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class Sleeping(
    @SerialName("id")
    val id: String,
    
    @SerialName("child_id")
    val childId: String,
    
    @SerialName("start_time")
    val startTime: String, // ISO format with time
    
    @SerialName("end_time")
    val endTime: String, // ISO format with time
    
    @SerialName("quality")
    val quality: SleepQuality? = null,
    
    @SerialName("notes")
    val notes: String? = null,
    
    @SerialName("created_at")
    val createdAt: String,
    
    @SerialName("updated_at")
    val updatedAt: String
) {
    fun getDurationInHours(): Double {
        return try {
            val start = kotlinx.datetime.Instant.parse(startTime)
            val end = kotlinx.datetime.Instant.parse(endTime)
            val durationMillis = (end - start).inWholeMilliseconds
            durationMillis / (1000.0 * 60.0 * 60.0) // Convert to hours
        } catch (e: Exception) {
            0.0
        }
    }
}

@Serializable
enum class SleepQuality {
    @SerialName("excellent")
    EXCELLENT,
    
    @SerialName("good")
    GOOD,
    
    @SerialName("fair")
    FAIR,
    
    @SerialName("poor")
    POOR
}
