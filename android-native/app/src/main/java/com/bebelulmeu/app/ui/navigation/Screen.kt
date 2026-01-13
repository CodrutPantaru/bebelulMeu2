package com.bebelulmeu.app.ui.navigation

sealed class Screen(val route: String) {
    // Auth screens
    data object Login : Screen("login")
    data object Register : Screen("register")
    data object ForgotPassword : Screen("forgot_password")
    
    // Main screens
    data object Home : Screen("home")
    data object Measurements : Screen("measurements")
    data object Feeding : Screen("feeding")
    data object Sleeping : Screen("sleeping")
    data object Profile : Screen("profile")
    
    // Detail screens
    data object AddChild : Screen("add_child")
    data object AddMeasurement : Screen("add_measurement")
    data object AddFeeding : Screen("add_feeding")
    data object AddSleeping : Screen("add_sleeping")
    data object ChildDetails : Screen("child_details/{childId}") {
        fun createRoute(childId: String) = "child_details/$childId"
    }
}
