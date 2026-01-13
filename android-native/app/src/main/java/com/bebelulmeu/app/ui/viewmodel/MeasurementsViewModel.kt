package com.bebelulmeu.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.bebelulmeu.app.data.model.Measurement
import com.bebelulmeu.app.data.repository.MeasurementRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class MeasurementsUIState(
    val measurements: List<Measurement> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null
)

class MeasurementsViewModel : ViewModel() {
    
    private val repository = MeasurementRepository()
    
    private val _uiState = MutableStateFlow(MeasurementsUIState())
    val uiState: StateFlow<MeasurementsUIState> = _uiState.asStateFlow()
    
    /**
     * Load measurements for a child
     */
    fun loadMeasurements(childId: String) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.getMeasurements(childId)
            
            result.fold(
                onSuccess = { measurements ->
                    _uiState.value = _uiState.value.copy(
                        measurements = measurements,
                        isLoading = false
                    )
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to load measurements"
                    )
                }
            )
        }
    }
    
    /**
     * Create new measurement
     */
    fun createMeasurement(measurement: Measurement, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.createMeasurement(measurement)
            
            result.fold(
                onSuccess = {
                    // Reload measurements
                    loadMeasurements(measurement.childId)
                    onSuccess()
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to create measurement"
                    )
                }
            )
        }
    }
    
    /**
     * Update measurement
     */
    fun updateMeasurement(measurement: Measurement, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.updateMeasurement(measurement)
            
            result.fold(
                onSuccess = {
                    loadMeasurements(measurement.childId)
                    onSuccess()
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to update measurement"
                    )
                }
            )
        }
    }
    
    /**
     * Delete measurement
     */
    fun deleteMeasurement(measurementId: String, childId: String) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = repository.deleteMeasurement(measurementId)
            
            result.fold(
                onSuccess = {
                    loadMeasurements(childId)
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to delete measurement"
                    )
                }
            )
        }
    }
    
    /**
     * Get measurements by type
     */
    fun getMeasurementsByType(type: com.bebelulmeu.app.data.model.MeasurementType): List<Measurement> {
        return _uiState.value.measurements.filter { it.type == type }
    }
    
    /**
     * Clear error
     */
    fun clearError() {
        _uiState.value = _uiState.value.copy(error = null)
    }
}
