package com.bebelulmeu.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.bebelulmeu.app.data.model.Feeding
import com.bebelulmeu.app.data.repository.FeedingRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class FeedingUIState(
    val feedings: List<Feeding> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null
)

class FeedingViewModel : ViewModel() {
    
    private val repository = FeedingRepository()
    
    private val _uiState = MutableStateFlow(FeedingUIState())
    val uiState: StateFlow<FeedingUIState> = _uiState.asStateFlow()
    
    /**
     * Load feeding entries for a child
     */
    fun loadFeedings(childId: String) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.getFeedings(childId)
            
            result.fold(
                onSuccess = { feedings ->
                    _uiState.value = _uiState.value.copy(
                        feedings = feedings,
                        isLoading = false
                    )
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to load feedings"
                    )
                }
            )
        }
    }
    
    /**
     * Create new feeding entry
     */
    fun createFeeding(feeding: Feeding, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.createFeeding(feeding)
            
            result.fold(
                onSuccess = {
                    loadFeedings(feeding.childId)
                    onSuccess()
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to create feeding"
                    )
                }
            )
        }
    }
    
    /**
     * Update feeding entry
     */
    fun updateFeeding(feeding: Feeding, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.updateFeeding(feeding)
            
            result.fold(
                onSuccess = {
                    loadFeedings(feeding.childId)
                    onSuccess()
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to update feeding"
                    )
                }
            )
        }
    }
    
    /**
     * Delete feeding entry
     */
    fun deleteFeeding(feedingId: String, childId: String) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.deleteFeeding(feedingId)
            
            result.fold(
                onSuccess = {
                    loadFeedings(childId)
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to delete feeding"
                    )
                }
            )
        }
    }
    
    /**
     * Get feedings by type
     */
    fun getFeedingsByType(type: com.bebelulmeu.app.data.model.FeedingType): List<Feeding> {
        return _uiState.value.feedings.filter { it.type == type }
    }
    
    /**
     * Clear error
     */
    fun clearError() {
        _uiState.value = _uiState.value.copy(error = null)
    }
}
