package com.bebelulmeu.app.data.repository

import com.bebelulmeu.app.data.SupabaseClient
import com.bebelulmeu.app.data.model.Feeding
import io.github.jan.supabase.postgrest.from
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class FeedingRepository {
    
    private val supabase = SupabaseClient.client
    private val tableName = "feeding"
    
    /**
     * Get all feeding entries for a child
     */
    suspend fun getFeedings(childId: String): Result<List<Feeding>> = withContext(Dispatchers.IO) {
        return@withContext try {
            val feedings = supabase
                .from(tableName)
                .select {
                    filter {
                        eq("child_id", childId)
                    }
                }
                .decodeList<Feeding>()
            
            Result.success(feedings)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Get feeding entries for a date range
     */
    suspend fun getFeedingsByDateRange(
        childId: String,
        startDate: String,
        endDate: String
    ): Result<List<Feeding>> = withContext(Dispatchers.IO) {
        return@withContext try {
            val feedings = supabase
                .from(tableName)
                .select {
                    filter {
                        eq("child_id", childId)
                        gte("date", startDate)
                        lte("date", endDate)
                    }
                }
                .decodeList<Feeding>()
            
            Result.success(feedings)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Create new feeding entry
     */
    suspend fun createFeeding(feeding: Feeding): Result<Feeding> = withContext(Dispatchers.IO) {
        return@withContext try {
            val created = supabase
                .from(tableName)
                .insert(feeding)
                .decodeSingle<Feeding>()
            
            Result.success(created)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Update feeding entry
     */
    suspend fun updateFeeding(feeding: Feeding): Result<Feeding> = withContext(Dispatchers.IO) {
        return@withContext try {
            val updated = supabase
                .from(tableName)
                .update(feeding) {
                    filter {
                        eq("id", feeding.id)
                    }
                }
                .decodeSingle<Feeding>()
            
            Result.success(updated)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Delete feeding entry
     */
    suspend fun deleteFeeding(feedingId: String): Result<Unit> = withContext(Dispatchers.IO) {
        return@withContext try {
            supabase
                .from(tableName)
                .delete {
                    filter {
                        eq("id", feedingId)
                    }
                }
            
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
