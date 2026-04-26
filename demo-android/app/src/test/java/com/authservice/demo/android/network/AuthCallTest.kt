package com.authservice.demo.android.network

import com.google.common.truth.Truth.assertThat
import kotlinx.coroutines.test.runTest
import org.junit.Test

class AuthCallTest {

    @Test fun `unwraps successful envelope`() = runTest {
        val result = runAuthCall { AuthEnvelope(data = "ok") }
        assertThat(result).isEqualTo("ok")
    }

    @Test(expected = AuthError.Action::class)
    fun `throws Action when envelope has error`() = runTest {
        runAuthCall<String> {
            AuthEnvelope(error = AuthEnvelopeError(code = "EMAIL_NOT_VERIFIED", message = "verify"))
        }
    }

    @Test fun `Action error preserves code and message`() = runTest {
        try {
            runAuthCall<String> {
                AuthEnvelope(error = AuthEnvelopeError(code = "X", message = "y"))
            }
        } catch (e: AuthError.Action) {
            assertThat(e.code).isEqualTo("X")
            assertThat(e.message).isEqualTo("y")
        }
    }

    @Test(expected = AuthError.Empty::class)
    fun `throws Empty when both data and error are null`() = runTest {
        runAuthCall<String> { AuthEnvelope() }
    }

    @Test(expected = AuthError.Network::class)
    fun `wraps IOException as Network`() = runTest {
        runAuthCall<String> { throw java.io.IOException("connection refused") }
    }
}
