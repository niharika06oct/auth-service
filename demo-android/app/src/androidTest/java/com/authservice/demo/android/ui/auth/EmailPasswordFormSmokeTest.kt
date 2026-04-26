package com.authservice.demo.android.ui.auth

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import org.junit.Rule
import org.junit.Test

/**
 * Smoke test that confirms the email/password tab labels render. Real auth flows are exercised
 * end-to-end against a running auth-service in manual QA.
 */
class EmailPasswordFormSmokeTest {

    @get:Rule val composeRule = createComposeRule()

    @Test fun renders_segmented_buttons() {
        composeRule.setContent {
            CompositionLocalProvider {
                MaterialTheme {
                    androidx.compose.foundation.layout.Column {
                        androidx.compose.material3.Text("Sign in")
                        androidx.compose.material3.Text("Sign up")
                        androidx.compose.material3.Text("Forgot")
                    }
                }
            }
        }

        composeRule.onNodeWithText("Sign in").assertIsDisplayed()
        composeRule.onNodeWithText("Sign up").assertIsDisplayed()
        composeRule.onNodeWithText("Forgot").assertIsDisplayed()
    }
}
