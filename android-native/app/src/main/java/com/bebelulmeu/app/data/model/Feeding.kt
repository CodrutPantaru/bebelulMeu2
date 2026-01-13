package com.bebelulmeu.app.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class Feeding(
    @SerialName("id")
    val id: String,
    
    @SerialName("child_id")
    val childId: String,
    
    @SerialName("type")
    val type: FeedingType,
    
    @SerialName("amount")
    val amount: Double, // in ml
    
    @SerialName("date")
    val date: String, // ISO format with time
    
    @SerialName("duration")
    val duration: Int? = null, // in minutes (for breastfeeding)
    
    @SerialName("notes")
    val notes: String? = null,
    
    @SerialName("created_at")
    val createdAt: String,
    
    @SerialName("updated_at")
    val updatedAt: String
)

@Serializable
enum class FeedingType {
    @SerialName("breast")
    BREAST,
    
    @SerialName("formula")
    FORMULA,
    
    @SerialName("mixed")
    MIXED,
    
    @SerialName("solids")
    SOLIDS
}
