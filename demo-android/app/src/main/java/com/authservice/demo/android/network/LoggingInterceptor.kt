package com.authservice.demo.android.network

import com.authservice.demo.android.BuildConfig
import okhttp3.logging.HttpLoggingInterceptor

/**
 * OkHttp body-level logging in debug; nothing in release.
 */
fun debugLoggingInterceptor(): HttpLoggingInterceptor = HttpLoggingInterceptor().apply {
    level = if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.BODY else HttpLoggingInterceptor.Level.NONE
}
