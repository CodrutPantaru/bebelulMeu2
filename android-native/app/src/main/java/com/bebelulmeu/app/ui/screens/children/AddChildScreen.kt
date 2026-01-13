package com.bebelulmeu.app.ui.screens.children

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.bebelulmeu.app.data.model.Child
import com.bebelulmeu.app.data.model.Gender
import com.bebelulmeu.app.ui.viewmodel.HomeViewModel
import java.util.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddChildScreen(
    viewModel: HomeViewModel,
    userId: String,
    onNavigateBack: () -> Unit
) {
    var name by remember { mutableStateOf("") }
    var birthDate by remember { mutableStateOf("") }
    var gender by remember { mutableStateOf(Gender.MALE) }
    var showGenderMenu by remember { mutableStateOf(false) }
    var nameError by remember { mutableStateOf<String?>(null) }
    var dateError by remember { mutableStateOf<String?>(null) }
    
    val uiState by viewModel.uiState.collectAsState()
    
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Add Child") },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back")
                    }
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Name field
            OutlinedTextField(
                value = name,
                onValueChange = {
                    name = it
                    nameError = null
                },
                label = { Text("Child's Name") },
                modifier = Modifier.fillMaxWidth(),
                isError = nameError != null,
                supportingText = {
                    nameError?.let { Text(it) }
                }
            )
            
            // Birth date field
            OutlinedTextField(
                value = birthDate,
                onValueChange = {
                    birthDate = it
                    dateError = null
                },
                label = { Text("Birth Date (YYYY-MM-DD)") },
                modifier = Modifier.fillMaxWidth(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                isError = dateError != null,
                supportingText = {
                    dateError?.let { Text(it) }
                    if (dateError == null) {
                        Text("Format: YYYY-MM-DD (e.g., 2023-01-15)")
                    }
                }
            )
            
            // Gender dropdown
            ExposedDropdownMenuBox(
                expanded = showGenderMenu,
                onExpandedChange = { showGenderMenu = it }
            ) {
                OutlinedTextField(
                    value = when(gender) {
                        Gender.MALE -> "Male"
                        Gender.FEMALE -> "Female"
                    },
                    onValueChange = {},
                    readOnly = true,
                    label = { Text("Gender") },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = showGenderMenu) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .menuAnchor()
                )
                
                ExposedDropdownMenu(
                    expanded = showGenderMenu,
                    onDismissRequest = { showGenderMenu = false }
                ) {
                    DropdownMenuItem(
                        text = { Text("Male") },
                        onClick = {
                            gender = Gender.MALE
                            showGenderMenu = false
                        }
                    )
                    DropdownMenuItem(
                        text = { Text("Female") },
                        onClick = {
                            gender = Gender.FEMALE
                            showGenderMenu = false
                        }
                    )
                }
            }
            
            // Error message
            uiState.error?.let {
                Card(
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.errorContainer
                    )
                ) {
                    Text(
                        text = it,
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        modifier = Modifier.padding(16.dp)
                    )
                }
            }
            
            Spacer(modifier = Modifier.height(16.dp))
            
            // Save button
            Button(
                onClick = {
                    // Validate
                    var isValid = true
                    
                    if (name.isBlank()) {
                        nameError = "Name is required"
                        isValid = false
                    }
                    
                    if (birthDate.isBlank()) {
                        dateError = "Birth date is required"
                        isValid = false
                    } else if (!birthDate.matches(Regex("\\d{4}-\\d{2}-\\d{2}"))) {
                        dateError = "Invalid date format. Use YYYY-MM-DD"
                        isValid = false
                    }
                    
                    if (isValid) {
                        val child = Child(
                            id = UUID.randomUUID().toString(),
                            userId = userId,
                            name = name,
                            birthDate = birthDate,
                            gender = gender,
                            createdAt = "",
                            updatedAt = ""
                        )
                        
                        viewModel.createChild(child) {
                            onNavigateBack()
                        }
                    }
                },
                modifier = Modifier.fillMaxWidth(),
                enabled = !uiState.isLoading
            ) {
                if (uiState.isLoading) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(20.dp),
                        color = MaterialTheme.colorScheme.onPrimary
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                }
                Text("Save Child")
            }
        }
    }
}
