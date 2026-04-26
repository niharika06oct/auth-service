package com.authservice.demo.android.domain

/**
 * Mirror of the password policy enforced by the auth-service backend.
 * Source of truth: `auth-service/src/shared/auth-policies.ts`.
 */
object PasswordRules {
    const val MIN_LENGTH = 12

    private val UPPER_REGEX = Regex("[A-Z]")
    private val LOWER_REGEX = Regex("[a-z]")
    private val DIGIT_REGEX = Regex("\\d")
    private val SPECIAL_REGEX = Regex("[^A-Za-z0-9]")

    fun isValid(password: String): Boolean = unmetRequirements(password).isEmpty()

    fun unmetRequirements(password: String): List<Requirement> = buildList {
        if (password.length < MIN_LENGTH) add(Requirement.MinLength)
        if (!LOWER_REGEX.containsMatchIn(password)) add(Requirement.Lowercase)
        if (!UPPER_REGEX.containsMatchIn(password)) add(Requirement.Uppercase)
        if (!DIGIT_REGEX.containsMatchIn(password)) add(Requirement.Digit)
        if (!SPECIAL_REGEX.containsMatchIn(password)) add(Requirement.Special)
    }

    /** 0..4 strength score for the strength bar UI. */
    fun strength(password: String): Int {
        if (password.isEmpty()) return 0
        val unmet = unmetRequirements(password).size
        val total = Requirement.entries.size
        return (total - unmet).coerceIn(0, total - 1) + if (password.length >= MIN_LENGTH * 1.5) 1 else 0
    }

    enum class Requirement(val message: String) {
        MinLength("At least $MIN_LENGTH characters"),
        Lowercase("Lowercase letter"),
        Uppercase("Uppercase letter"),
        Digit("Number"),
        Special("Special character"),
    }
}
