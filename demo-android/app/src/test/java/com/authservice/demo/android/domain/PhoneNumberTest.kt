package com.authservice.demo.android.domain

import com.google.common.truth.Truth.assertThat
import org.junit.Test

class PhoneNumberTest {

    @Test fun `valid Indian E164 number is accepted`() {
        assertThat(PhoneNumber.isValid("+919876543210")).isTrue()
    }

    @Test fun `non-Indian numbers rejected`() {
        assertThat(PhoneNumber.isValid("+14155551234")).isFalse()
        assertThat(PhoneNumber.isValid("+919876")).isFalse()
        assertThat(PhoneNumber.isValid("9876543210")).isFalse()
    }

    @Test fun `numbers starting with 1-5 rejected`() {
        assertThat(PhoneNumber.isValid("+915876543210")).isFalse()
        assertThat(PhoneNumber.isValid("+911234567890")).isFalse()
    }

    @Test fun `digitsOnly extracts the local 10 digits`() {
        assertThat(PhoneNumber.digitsOnly("+919876543210")).isEqualTo("9876543210")
        assertThat(PhoneNumber.digitsOnly("9876543210")).isEqualTo("9876543210")
        assertThat(PhoneNumber.digitsOnly("098 765 43210")).isEqualTo("9876543210")
    }

    @Test fun `toE164 formats user input into +91 form`() {
        assertThat(PhoneNumber.toE164("9876543210")).isEqualTo("+919876543210")
        assertThat(PhoneNumber.toE164("+91 9876 543210")).isEqualTo("+919876543210")
    }

    @Test fun `pretty renders with spaces`() {
        assertThat(PhoneNumber.pretty("+919876543210")).isEqualTo("+91 98765 43210")
    }
}
