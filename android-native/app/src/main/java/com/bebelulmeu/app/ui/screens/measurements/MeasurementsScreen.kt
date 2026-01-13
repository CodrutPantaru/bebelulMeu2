package com.bebelulmeu.app.ui.screens.measurements

import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.navigation.NavController

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MeasurementsScreen(navController: NavController) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Măsurători") }
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = { /* TODO: Navigate to add measurement */ }
            ) {
                Icon(Icons.Default.Add, contentDescription = "Adaugă măsurătoare")
            }
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text(
                text = "Grafice de Creștere",
                style = MaterialTheme.typography.headlineMedium
            )
            Text(
                text = "TODO: Implement growth charts with MPAndroidChart",
                style = MaterialTheme.typography.bodyMedium,
                modifier = Modifier.padding(top = 16.dp)
            )
            Text(
                text = "- Weight chart with WHO percentiles",
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier.padding(top = 8.dp)
            )
            Text(
                text = "- Height chart with WHO percentiles",
                style = MaterialTheme.typography.bodySmall
            )
            Text(
                text = "- Head circumference chart",
                style = MaterialTheme.typography.bodySmall
            )
        }
    }
}
