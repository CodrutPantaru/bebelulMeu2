package com.bebelulmeu.app.data.repository

import com.bebelulmeu.app.data.SupabaseClient
import com.bebelulmeu.app.data.model.Measurement
import io.github.jan.supabase.postgrest.from
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class MeasurementRepository {
    
    private val supabase = SupabaseClient.client
    private val tableName = "measurements"
    
    /**
     * Get all measurements for a child
     */
    suspend fun getMeasurements(childId: String): Result<List<Measurement>> = withContext(Dispatchers.IO) {
        return@withContext try {
            val measurements = supabase
                .from(tableName)
                .select {
                    filter {
                        eq("child_id", childId)
                    }
                }
                .decodeList<Measurement>()
            
            Result.success(measurements)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Create new measurement
     */
    suspend fun createMeasurement(measurement: Measurement): Result<Measurement> = withContext(Dispatchers.IO) {
        return@withContext try {
            val created = supabase
                .from(tableName)
                .insert(measurement)
                .decodeSingle<Measurement>()
            
            Result.success(created)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Update measurement
     */
    suspend fun updateMeasurement(measurement: Measurement): Result<Measurement> = withContext(Dispatchers.IO) {
        return@withContext try {
            val updated = supabase
                .from(tableName)
                .update(measurement) {
                    filter {
                        eq("id", measurement.id)
                    }
                }
                .decodeSingle<Measurement>()
            
            Result.success(updated)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Delete measurement
     */
    suspend fun deleteMeasurement(measurementId: String): Result<Unit> = withContext(Dispatchers.IO) {
        return@withContext try {
            supabase
                .from(tableName)
                .delete {
                    filter {
                        eq("id", measurementId)
                    }
                }
            
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
