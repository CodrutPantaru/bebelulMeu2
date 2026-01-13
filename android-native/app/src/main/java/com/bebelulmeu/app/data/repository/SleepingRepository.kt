package com.bebelulmeu.app.data.repository

import com.bebelulmeu.app.data.SupabaseClient
import com.bebelulmeu.app.data.model.Sleeping
import io.github.jan.supabase.postgrest.from
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class SleepingRepository {
    
    private val supabase = SupabaseClient.client
    private val tableName = "sleeping"
    
    /**
     * Get all sleep entries for a child
     */
    suspend fun getSleepEntries(childId: String): Result<List<Sleeping>> = withContext(Dispatchers.IO) {
        return@withContext try {
            val sleepEntries = supabase
                .from(tableName)
                .select {
                    filter {
                        eq("child_id", childId)
                    }
                }
                .decodeList<Sleeping>()
            
            Result.success(sleepEntries)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Get sleep entries for a date range
     */
    suspend fun getSleepByDateRange(
        childId: String,
        startDate: String,
        endDate: String
    ): Result<List<Sleeping>> = withContext(Dispatchers.IO) {
        return@withContext try {
            val sleepEntries = supabase
                .from(tableName)
                .select {
                    filter {
                        eq("child_id", childId)
                        gte("start_time", startDate)
                        lte("start_time", endDate)
                    }
                }
                .decodeList<Sleeping>()
            
            Result.success(sleepEntries)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Create new sleep entry
     */
    suspend fun createSleepEntry(sleeping: Sleeping): Result<Sleeping> = withContext(Dispatchers.IO) {
        return@withContext try {
            val created = supabase
                .from(tableName)
                .insert(sleeping)
                .decodeSingle<Sleeping>()
            
            Result.success(created)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Update sleep entry
     */
    suspend fun updateSleepEntry(sleeping: Sleeping): Result<Sleeping> = withContext(Dispatchers.IO) {
        return@withContext try {
            val updated = supabase
                .from(tableName)
                .update(sleeping) {
                    filter {
                        eq("id", sleeping.id)
                    }
                }
                .decodeSingle<Sleeping>()
            
            Result.success(updated)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Delete sleep entry
     */
    suspend fun deleteSleepEntry(sleepId: String): Result<Unit> = withContext(Dispatchers.IO) {
        return@withContext try {
            supabase
                .from(tableName)
                .delete {
                    filter {
                        eq("id", sleepId)
                    }
                }
            
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
