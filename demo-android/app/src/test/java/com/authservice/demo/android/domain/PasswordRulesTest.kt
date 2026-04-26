package com.authservice.demo.android.domain

import com.google.common.truth.Truth.assertThat
import org.junit.Test

class PasswordRulesTest {

    @Test fun `valid password passes all rules`() {
        assertThat(PasswordRules.isValid("Hunter2-IsTooWeak")).isTrue()
    }

    @Test fun `too short fails`() {
        assertThat(PasswordRules.isValid("Aa1!")).isFalse()
        val unmet = PasswordRules.unmetRequirements("Aa1!")
        assertThat(unmet).contains(PasswordRules.Requirement.MinLength)
    }

    @Test fun `missing special character fails`() {
        val pw = "Aaaaaaaaaaaa1B"
        assertThat(PasswordRules.isValid(pw)).isFalse()
        assertThat(PasswordRules.unmetRequirements(pw)).contains(PasswordRules.Requirement.Special)
    }

    @Test fun `missing digit fails`() {
        val pw = "Aaaaaaaaaaaa!B"
        assertThat(PasswordRules.isValid(pw)).isFalse()
        assertThat(PasswordRules.unmetRequirements(pw)).contains(PasswordRules.Requirement.Digit)
    }

    @Test fun `missing uppercase fails`() {
        val pw = "aaaaaaaaaaaa1!"
        assertThat(PasswordRules.isValid(pw)).isFalse()
        assertThat(PasswordRules.unmetRequirements(pw)).contains(PasswordRules.Requirement.Uppercase)
    }

    @Test fun `strength scores increase with complexity`() {
        val weak = PasswordRules.strength("aaa")
        val medium = PasswordRules.strength("Aaaaa1!a")
        val strong = PasswordRules.strength("Aaaaaaaaaa1!Bb")
        assertThat(weak).isLessThan(medium)
        assertThat(medium).isAtMost(strong)
    }
}
