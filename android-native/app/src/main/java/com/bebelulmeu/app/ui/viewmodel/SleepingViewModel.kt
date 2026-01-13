package com.bebelulmeu.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.bebelulmeu.app.data.model.Sleeping
import com.bebelulmeu.app.data.repository.SleepingRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class SleepingUIState(
    val sleepEntries: List<Sleeping> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null
)

class SleepingViewModel : ViewModel() {
    
    private val repository = SleepingRepository()
    
    private val _uiState = MutableStateFlow(SleepingUIState())
    val uiState: StateFlow<SleepingUIState> = _uiState.asStateFlow()
    
    /**
     * Load sleep entries for a child
     */
    fun loadSleepEntries(childId: String) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.getSleepEntries(childId)
            
            result.fold(
                onSuccess = { sleepEntries ->
                    _uiState.value = _uiState.value.copy(
                        sleepEntries = sleepEntries,
                        isLoading = false
                    )
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to load sleep entries"
                    )
                }
            )
        }
    }
    
    /**
     * Create new sleep entry
     */
    fun createSleepEntry(sleeping: Sleeping, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.createSleepEntry(sleeping)
            
            result.fold(
                onSuccess = {
                    loadSleepEntries(sleeping.childId)
                    onSuccess()
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to create sleep entry"
                    )
                }
            )
        }
    }
    
    /**
     * Update sleep entry
     */
    fun updateSleepEntry(sleeping: Sleeping, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.updateSleepEntry(sleeping)
            
            result.fold(
                onSuccess = {
                    loadSleepEntries(sleeping.childId)
                    onSuccess()
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to update sleep entry"
                    )
                }
            )
        }
    }
    
    /**
     * Delete sleep entry
     */
    fun deleteSleepEntry(sleepId: String, childId: String) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.deleteSleepEntry(sleepId)
            
            result.fold(
                onSuccess = {
                    loadSleepEntries(childId)
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to delete sleep entry"
                    )
                }
            )
        }
    }
    
    /**
     * Get average sleep duration
     */
    fun getAverageSleepDuration(): Double {
        val entries = _uiState.value.sleepEntries
        if (entries.isEmpty()) return 0.0
        
        return entries.mapNotNull { it.getDurationInHours() }.average()
    }
    
    /**
     * Clear error
     */
    fun clearError() {
        _uiState.value = _uiState.value.copy(error = null)
    }
}
