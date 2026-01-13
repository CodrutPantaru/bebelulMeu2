package com.bebelulmeu.app.ui.screens.measurements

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
import com.bebelulmeu.app.data.model.Measurement
import com.bebelulmeu.app.data.model.MeasurementType
import com.bebelulmeu.app.ui.viewmodel.MeasurementsViewModel
import java.util.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddMeasurementScreen(
    viewModel: MeasurementsViewModel,
    childId: String,
    onNavigateBack: () -> Unit
) {
    var measurementType by remember { mutableStateOf(MeasurementType.WEIGHT) }
    var value by remember { mutableStateOf("") }
    var date by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }
    var showTypeMenu by remember { mutableStateOf(false) }
    var valueError by remember { mutableStateOf<String?>(null) }
    var dateError by remember { mutableStateOf<String?>(null) }
    
    val uiState by viewModel.uiState.collectAsState()
    
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Add Measurement") },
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
            // Measurement type dropdown
            ExposedDropdownMenuBox(
                expanded = showTypeMenu,
                onExpandedChange = { showTypeMenu = it }
            ) {
                OutlinedTextField(
                    value = when(measurementType) {
                        MeasurementType.WEIGHT -> "Weight (kg)"
                        MeasurementType.HEIGHT -> "Height (cm)"
                        MeasurementType.HEAD_CIRCUMFERENCE -> "Head Circumference (cm)"
                    },
                    onValueChange = {},
                    readOnly = true,
                    label = { Text("Measurement Type") },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = showTypeMenu) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .menuAnchor()
                )
                
                ExposedDropdownMenu(
                    expanded = showTypeMenu,
                    onDismissRequest = { showTypeMenu = false }
                ) {
                    DropdownMenuItem(
                        text = { Text("Weight (kg)") },
                        onClick = {
                            measurementType = MeasurementType.WEIGHT
                            showTypeMenu = false
                        }
                    )
                    DropdownMenuItem(
                        text = { Text("Height (cm)") },
                        onClick = {
                            measurementType = MeasurementType.HEIGHT
                            showTypeMenu = false
                        }
                    )
                    DropdownMenuItem(
                        text = { Text("Head Circumference (cm)") },
                        onClick = {
                            measurementType = MeasurementType.HEAD_CIRCUMFERENCE
                            showTypeMenu = false
                        }
                    )
                }
            }
            
            // Value field
            OutlinedTextField(
                value = value,
                onValueChange = {
                    value = it
                    valueError = null
                },
                label = { 
                    Text(when(measurementType) {
                        MeasurementType.WEIGHT -> "Weight (kg)"
                        MeasurementType.HEIGHT -> "Height (cm)"
                        MeasurementType.HEAD_CIRCUMFERENCE -> "Head Circumference (cm)"
                    })
                },
                modifier = Modifier.fillMaxWidth(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                isError = valueError != null,
                supportingText = {
                    valueError?.let { Text(it) }
                }
            )
            
            // Date field
            OutlinedTextField(
                value = date,
                onValueChange = {
                    date = it
                    dateError = null
                },
                label = { Text("Date (YYYY-MM-DD)") },
                modifier = Modifier.fillMaxWidth(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                isError = dateError != null,
                supportingText = {
                    dateError?.let { Text(it) }
                    if (dateError == null) {
                        Text("Format: YYYY-MM-DD (e.g., ${getCurrentDate()})")
                    }
                }
            )
            
            // Notes field
            OutlinedTextField(
                value = notes,
                onValueChange = { notes = it },
                label = { Text("Notes (optional)") },
                modifier = Modifier.fillMaxWidth(),
                minLines = 3,
                maxLines = 5
            )
            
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
                    
                    if (value.isBlank()) {
                        valueError = "Value is required"
                        isValid = false
                    } else {
                        try {
                            value.toDouble()
                        } catch (e: NumberFormatException) {
                            valueError = "Invalid number format"
                            isValid = false
                        }
                    }
                    
                    if (date.isBlank()) {
                        dateError = "Date is required"
                        isValid = false
                    } else if (!date.matches(Regex("\\d{4}-\\d{2}-\\d{2}"))) {
                        dateError = "Invalid date format. Use YYYY-MM-DD"
                        isValid = false
                    }
                    
                    if (isValid) {
                        val measurement = Measurement(
                            id = UUID.randomUUID().toString(),
                            childId = childId,
                            type = measurementType,
                            value = value.toDouble(),
                            date = date,
                            notes = notes.ifBlank { null },
                            createdAt = "",
                            updatedAt = ""
                        )
                        
                        viewModel.createMeasurement(measurement) {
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
                Text("Save Measurement")
            }
        }
    }
}

private fun getCurrentDate(): String {
    val calendar = java.util.Calendar.getInstance()
    val year = calendar.get(java.util.Calendar.YEAR)
    val month = calendar.get(java.util.Calendar.MONTH) + 1
    val day = calendar.get(java.util.Calendar.DAY_OF_MONTH)
    return String.format("%04d-%02d-%02d", year, month, day)
}
