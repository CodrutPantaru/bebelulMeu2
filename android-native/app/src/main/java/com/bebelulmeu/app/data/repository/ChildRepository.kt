package com.bebelulmeu.app.data.repository

import com.bebelulmeu.app.data.SupabaseClient
import com.bebelulmeu.app.data.model.Child
import io.github.jan.supabase.postgrest.from
import io.github.jan.supabase.postgrest.query.Columns
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class ChildRepository {
    
    private val supabase = SupabaseClient.client
    private val tableName = "children"
    
    /**
     * Get all children for current user
     */
    suspend fun getChildren(userId: String): Result<List<Child>> = withContext(Dispatchers.IO) {
        return@withContext try {
            val children = supabase
                .from(tableName)
                .select {
                    filter {
                        eq("user_id", userId)
                    }
                }
                .decodeList<Child>()
            
            Result.success(children)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Get child by ID
     */
    suspend fun getChildById(childId: String): Result<Child> = withContext(Dispatchers.IO) {
        return@withContext try {
            val child = supabase
                .from(tableName)
                .select {
                    filter {
                        eq("id", childId)
                    }
                }
                .decodeSingle<Child>()
            
            Result.success(child)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Create new child
     */
    suspend fun createChild(child: Child): Result<Child> = withContext(Dispatchers.IO) {
        return@withContext try {
            val created = supabase
                .from(tableName)
                .insert(child)
                .decodeSingle<Child>()
            
            Result.success(created)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Update existing child
     */
    suspend fun updateChild(child: Child): Result<Child> = withContext(Dispatchers.IO) {
        return@withContext try {
            val updated = supabase
                .from(tableName)
                .update(child) {
                    filter {
                        eq("id", child.id)
                    }
                }
                .decodeSingle<Child>()
            
            Result.success(updated)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    /**
     * Delete child
     */
    suspend fun deleteChild(childId: String): Result<Unit> = withContext(Dispatchers.IO) {
        return@withContext try {
            supabase
                .from(tableName)
                .delete {
                    filter {
                        eq("id", childId)
                    }
                }
            
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
