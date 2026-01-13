package com.bebelulmeu.app.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.datetime.LocalDate

@Serializable
data class Child(
    @SerialName("id")
    val id: String,
    
    @SerialName("user_id")
    val userId: String,
    
    @SerialName("name")
    val name: String,
    
    @SerialName("birth_date")
    val birthDate: String, // ISO format: YYYY-MM-DD
    
    @SerialName("gender")
    val gender: Gender,
    
    @SerialName("birth_weight")
    val birthWeight: Double? = null,
    
    @SerialName("birth_height")
    val birthHeight: Double? = null,
    
    @SerialName("birth_head_circumference")
    val birthHeadCircumference: Double? = null,
    
    @SerialName("created_at")
    val createdAt: String,
    
    @SerialName("updated_at")
    val updatedAt: String
) {
    fun getAgeInMonths(currentDate: String = kotlinx.datetime.Clock.System.now().toString()): Double {
        val birth = LocalDate.parse(birthDate)
        val current = LocalDate.parse(currentDate.substring(0, 10))
        
        val years = current.year - birth.year
        val months = current.monthNumber - birth.monthNumber
        val days = current.dayOfMonth - birth.dayOfMonth
        
        return (years * 12 + months + days / 30.0)
    }
}

@Serializable
enum class Gender {
    @SerialName("male")
    MALE,
    
    @SerialName("female")
    FEMALE
}
