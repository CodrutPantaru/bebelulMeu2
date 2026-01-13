package com.bebelulmeu.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.bebelulmeu.app.data.model.Child
import com.bebelulmeu.app.data.repository.AuthRepository
import com.bebelulmeu.app.data.repository.ChildRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class HomeUIState(
    val children: List<Child> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null
)

class HomeViewModel(
    private val childRepository: ChildRepository = ChildRepository(),
    private val authRepository: AuthRepository = AuthRepository()
) : ViewModel() {
    
    private val _uiState = MutableStateFlow(HomeUIState())
    val uiState: StateFlow<HomeUIState> = _uiState.asStateFlow()
    
    init {
        loadChildren()
    }
    
    fun loadChildren() {
        val userId = authRepository.getCurrentUserId()
        if (userId == null) {
            _uiState.value = _uiState.value.copy(
                error = "User not authenticated"
            )
            return
        }
        
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = childRepository.getChildren(userId)
            
            result.fold(
                onSuccess = { children ->
                    _uiState.value = _uiState.value.copy(
                        children = children,
                        isLoading = false
                    )
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to load children"
                    )
                }
            )
        }
    }
    
    fun deleteChild(childId: String) {
        viewModelScope.launch {
            val result = childRepository.deleteChild(childId)
            
            result.fold(
                onSuccess = {
                    // Reload children after deletion
                    loadChildren()
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        error = exception.message ?: "Failed to delete child"
                    )
                }
            )
        }
    }
    
    fun createChild(child: Child, onSuccess: () -> Unit) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, error = null)
            
            val result = childRepository.createChild(child)
            
            result.fold(
                onSuccess = {
                    loadChildren()
                    onSuccess()
                },
                onFailure = { exception ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        error = exception.message ?: "Failed to create child"
                    )
                }
            )
        }
    }
    
    fun clearError() {
        _uiState.value = _uiState.value.copy(error = null)
    }
}
