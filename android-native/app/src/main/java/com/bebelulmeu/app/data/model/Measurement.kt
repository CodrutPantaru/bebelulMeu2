package com.bebelulmeu.app.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class Measurement(
    @SerialName("id")
    val id: String,
    
    @SerialName("child_id")
    val childId: String,
    
    @SerialName("type")
    val type: MeasurementType,
    
    @SerialName("value")
    val value: Double,
    
    @SerialName("date")
    val date: String, // ISO format
    
    @SerialName("notes")
    val notes: String? = null,
    
    @SerialName("created_at")
    val createdAt: String,
    
    @SerialName("updated_at")
    val updatedAt: String
)

@Serializable
enum class MeasurementType {
    @SerialName("weight")
    WEIGHT, // in grams
    
    @SerialName("height")
    HEIGHT, // in cm
    
    @SerialName("head_circumference")
    HEAD_CIRCUMFERENCE // in cm
}
