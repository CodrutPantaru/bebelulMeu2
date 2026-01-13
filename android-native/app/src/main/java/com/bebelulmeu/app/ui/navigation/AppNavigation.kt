package com.bebelulmeu.app.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.bebelulmeu.app.data.repository.AuthRepository
import com.bebelulmeu.app.ui.screens.auth.LoginScreen
import com.bebelulmeu.app.ui.screens.children.AddChildScreen
import com.bebelulmeu.app.ui.screens.home.HomeScreen
import com.bebelulmeu.app.ui.screens.measurements.AddMeasurementScreen
import com.bebelulmeu.app.ui.screens.measurements.MeasurementsScreen
import com.bebelulmeu.app.ui.screens.feeding.FeedingScreen
import com.bebelulmeu.app.ui.screens.sleeping.SleepingScreen
import com.bebelulmeu.app.ui.screens.profile.ProfileScreen
import com.bebelulmeu.app.ui.viewmodel.AuthViewModel
import com.bebelulmeu.app.ui.viewmodel.HomeViewModel
import com.bebelulmeu.app.ui.viewmodel.MeasurementsViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AppNavigation(
    authViewModel: AuthViewModel = viewModel()
) {
    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDestination = navBackStackEntry?.destination
    
    val uiState by authViewModel.uiState.collectAsState()
    val isAuthenticated = uiState.isAuthenticated
    
    if (!isAuthenticated) {
        NavHost(
            navController = navController,
            startDestination = Screen.Login.route
        ) {
            composable(Screen.Login.route) {
                LoginScreen(
                    onLoginSuccess = {
                        navController.navigate(Screen.Home.route) {
                            popUpTo(Screen.Login.route) { inclusive = true }
                        }
                    },
                    viewModel = authViewModel
                )
            }
        }
    } else {
        Scaffold(
            bottomBar = {
                NavigationBar {
                    bottomNavItems.forEach { item ->
                        NavigationBarItem(
                            icon = { Icon(item.icon, contentDescription = item.label) },
                            label = { Text(item.label) },
                            selected = currentDestination?.hierarchy?.any { it.route == item.route } == true,
                            onClick = {
                                navController.navigate(item.route) {
                                    popUpTo(navController.graph.findStartDestination().id) {
                                        saveState = true
                                    }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            }
                        )
                    }
                }
            }
        ) { paddingValues ->
            NavHost(
                navController = navController,
                startDestination = Screen.Home.route,
                modifier = Modifier.padding(paddingValues)
            ) {
                composable(Screen.Home.route) {
                    HomeScreen(navController)
                }
                composable(Screen.Measurements.route) {
                    MeasurementsScreen(navController)
                }
                composable(Screen.Feeding.route) {
                    FeedingScreen(navController)
                }
                composable(Screen.Sleeping.route) {
                    SleepingScreen(navController)
                }
                composable(Screen.Profile.route) {
                    ProfileScreen(navController)
                }
                
                // Add screens
                composable(Screen.AddChild.route) {
                    val homeViewModel: HomeViewModel = viewModel()
                    val authRepository = AuthRepository()
                    val userId = authRepository.getCurrentUserId() ?: ""
                    
                    AddChildScreen(
                        viewModel = homeViewModel,
                        userId = userId,
                        onNavigateBack = { navController.navigateUp() }
                    )
                }
                
                composable(Screen.AddMeasurement.route) {
                    // TODO: Get childId from navigation arguments
                    val childId = "" // This should come from navigation arguments
                    val viewModel: MeasurementsViewModel = viewModel()
                    AddMeasurementScreen(
                        viewModel = viewModel,
                        childId = childId,
                        onNavigateBack = { navController.popBackStack() }
                    )
                }
            }
        }
    }
}

data class BottomNavItem(
    val route: String,
    val icon: androidx.compose.ui.graphics.vector.ImageVector,
    val label: String
)

val bottomNavItems = listOf(
    BottomNavItem(Screen.Home.route, Icons.Default.Home, "Acasă"),
    BottomNavItem(Screen.Measurements.route, Icons.Default.ShowChart, "Măsurători"),
    BottomNavItem(Screen.Feeding.route, Icons.Default.Restaurant, "Alimentație"),
    BottomNavItem(Screen.Sleeping.route, Icons.Default.Bedtime, "Somn"),
    BottomNavItem(Screen.Profile.route, Icons.Default.Person, "Profil")
)
