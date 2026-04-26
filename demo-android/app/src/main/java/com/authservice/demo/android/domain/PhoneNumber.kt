package com.authservice.demo.android.domain

/**
 * Phone number helpers. The auth-service backend accepts Indian numbers in E.164 format
 * (`+91XXXXXXXXXX` where the first digit after +91 is 6-9).
 */
object PhoneNumber {
    private const val COUNTRY_CODE = "+91"
    private val IN_REGEX = Regex("^\\+91[6-9]\\d{9}$")

    /** True iff [raw] is a valid E.164 Indian mobile number. */
    fun isValid(raw: String): Boolean = IN_REGEX.matches(raw)

    /** Strip every non-digit (and leading 0) and return the local 10-digit segment, or null. */
    fun digitsOnly(raw: String): String? {
        val digits = raw.filter { it.isDigit() }
        val trimmed = digits.removePrefix("91").removePrefix("0").trim()
        return trimmed.takeIf { it.length == 10 && it.firstOrNull()?.let { c -> c in '6'..'9' } == true }
    }

    /** Build a wire-format `+91XXXXXXXXXX` from any user-supplied input, or null on bad input. */
    fun toE164(raw: String): String? = digitsOnly(raw)?.let { "$COUNTRY_CODE$it" }

    /** Render `+91 9XXXX XXXXX` for display. */
    fun pretty(e164: String): String {
        if (!isValid(e164)) return e164
        val local = e164.removePrefix(COUNTRY_CODE)
        return "$COUNTRY_CODE ${local.substring(0, 5)} ${local.substring(5)}"
    }
}
