package com.authservice.demo.android.ui.playground

import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import com.authservice.demo.android.theme.DemoTheme
import org.junit.Rule
import org.junit.Test

class PlaygroundNavTest {

    @get:Rule val composeRule = createComposeRule()

    @Test fun overview_renders() {
        composeRule.setContent {
            DemoTheme {
                MaterialTheme {
                    PlaygroundScaffold(onBack = {})
                }
            }
        }
        composeRule.onNodeWithText("Playground").assertIsDisplayed()
    }
}
