package com.authservice.demo.android.di

import com.authservice.demo.android.BuildConfig
import com.authservice.demo.android.network.AuthApi
import com.authservice.demo.android.network.BearerTokenInterceptor
import com.authservice.demo.android.network.TenantHeadersInterceptor
import com.authservice.demo.android.network.debugLoggingInterceptor
import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import java.util.concurrent.TimeUnit
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object NetworkModule {

    @Provides
    @Singleton
    fun provideJson(): Json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
        coerceInputValues = true
    }

    @Provides
    @Singleton
    fun provideBaseUrl(): HttpUrl =
        BuildConfig.AUTH_BASE_URL.trimEnd('/').plus('/').toHttpUrl()

    @Provides
    @Singleton
    fun provideOkHttpClient(
        tenantHeaders: TenantHeadersInterceptor,
        bearerToken: BearerTokenInterceptor,
    ): OkHttpClient = OkHttpClient.Builder()
        .addInterceptor(tenantHeaders)
        .addInterceptor(bearerToken)
        .addInterceptor(debugLoggingInterceptor())
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()

    @Provides
    @Singleton
    fun provideRetrofit(
        baseUrl: HttpUrl,
        okHttp: OkHttpClient,
        json: Json,
    ): Retrofit = Retrofit.Builder()
        .baseUrl(baseUrl)
        .client(okHttp)
        .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
        .build()

    @Provides
    @Singleton
    fun provideAuthApi(retrofit: Retrofit): AuthApi = retrofit.create(AuthApi::class.java)
}
