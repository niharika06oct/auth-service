import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ksp)
    alias(libs.plugins.hilt)
    alias(libs.plugins.detekt)
    // google-services is applied conditionally below when google-services.json is present.
}

val localProps = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}

fun localProp(name: String, default: String = ""): String =
    (findProperty(name) as? String)
        ?: localProps.getProperty(name)
        ?: System.getenv(name)
        ?: default

fun buildConfigString(value: String): String =
    "\"${value.replace("\\", "\\\\").replace("\"", "\\\"")}\""

android {
    namespace = "com.authservice.demo.android"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.authservice.demo.android"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables { useSupportLibrary = true }

        manifestPlaceholders["oauthCallbackScheme"] = "authdemo"
        manifestPlaceholders["oauthCallbackHost"] = "oauth-callback"
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
            isDebuggable = true
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    flavorDimensions += "environment"
    productFlavors {
        create("dev") {
            dimension = "environment"
            applicationIdSuffix = ".dev"
            versionNameSuffix = "-dev"
            buildConfigField(
                "String",
                "AUTH_BASE_URL",
                buildConfigString(
                    localProp(
                        "DEV_AUTH_BASE_URL",
                        localProp("AUTH_BASE_URL", "http://10.0.2.2:4000")
                    )
                )
            )
            buildConfigField(
                "String",
                "GOOGLE_WEB_CLIENT_ID",
                buildConfigString(
                    localProp("DEV_GOOGLE_WEB_CLIENT_ID", localProp("GOOGLE_WEB_CLIENT_ID"))
                )
            )
            buildConfigField(
                "boolean",
                "OBSERVABILITY_ENABLED",
                localProp(
                    "DEV_OBSERVABILITY_ENABLED",
                    localProp("OBSERVABILITY_ENABLED", "false")
                )
            )
        }
        create("prod") {
            dimension = "environment"
            buildConfigField(
                "String",
                "AUTH_BASE_URL",
                buildConfigString(localProp("PROD_AUTH_BASE_URL"))
            )
            buildConfigField(
                "String",
                "GOOGLE_WEB_CLIENT_ID",
                buildConfigString(
                    localProp("PROD_GOOGLE_WEB_CLIENT_ID", localProp("GOOGLE_WEB_CLIENT_ID"))
                )
            )
            buildConfigField(
                "boolean",
                "OBSERVABILITY_ENABLED",
                localProp(
                    "PROD_OBSERVABILITY_ENABLED",
                    localProp("OBSERVABILITY_ENABLED", "false")
                )
            )
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += setOf(
                "META-INF/AL2.0",
                "META-INF/LGPL2.1",
                "META-INF/{INDEX.LIST,DEPENDENCIES,LICENSE.md,NOTICE.md}"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
        freeCompilerArgs = freeCompilerArgs + listOf(
            "-opt-in=kotlin.RequiresOptIn",
            "-opt-in=kotlinx.coroutines.ExperimentalCoroutinesApi",
            "-opt-in=androidx.compose.material3.ExperimentalMaterial3Api",
            "-opt-in=androidx.compose.foundation.ExperimentalFoundationApi",
            "-opt-in=androidx.compose.animation.ExperimentalAnimationApi",
        )
    }

    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            isReturnDefaultValues = true
        }
    }
}

// Apply google-services only when the user has supplied a google-services.json.
if (file("google-services.json").exists()) {
    apply(plugin = libs.plugins.google.services.get().pluginId)
}

detekt {
    parallel = true
    buildUponDefaultConfig = true
    config.setFrom(files("$rootDir/detekt.yml").filter { it.exists() })
    autoCorrect = false
}

dependencies {
    implementation(platform(libs.compose.bom))
    androidTestImplementation(platform(libs.compose.bom))

    // Compose
    implementation(libs.compose.ui)
    implementation(libs.compose.ui.graphics)
    implementation(libs.compose.ui.tooling.preview)
    implementation(libs.compose.foundation)
    implementation(libs.compose.material3)
    implementation(libs.compose.material3.window.size)
    implementation(libs.compose.material.icons.extended)
    implementation(libs.compose.runtime)
    implementation(libs.compose.ui.text.google.fonts)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.window)

    // DI
    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)
    implementation(libs.hilt.navigation.compose)

    // Coroutines + serialization
    implementation(libs.coroutines.core)
    implementation(libs.coroutines.android)
    implementation(libs.kotlinx.serialization.json)

    // Networking
    implementation(libs.retrofit)
    implementation(libs.retrofit.kotlinx.serialization)
    implementation(libs.okhttp)
    implementation(libs.okhttp.logging)

    // Persistence
    implementation(libs.datastore.preferences)
    implementation(libs.security.crypto)

    // Auth: Google Sign-In paths
    implementation(libs.credentials)
    implementation(libs.credentials.play.services)
    implementation(libs.googleid)
    implementation(libs.play.services.auth)
    implementation(libs.browser)

    // QR rendering for the Observability page demo
    implementation(libs.zxing.core)

    // Images
    implementation(libs.coil.compose)

    // Firebase observability (optional; classes guarded by BuildConfig.OBSERVABILITY_ENABLED)
    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.analytics)
    implementation(libs.firebase.config)

    // Static analysis
    detektPlugins(libs.detekt.formatting)

    // Test
    testImplementation(libs.junit)
    testImplementation(libs.truth)
    testImplementation(libs.coroutines.test)
    testImplementation(libs.turbine)
    testImplementation(libs.okhttp.mockwebserver)

    androidTestImplementation(libs.androidx.test.junit)
    androidTestImplementation(libs.androidx.test.runner)
    androidTestImplementation(libs.androidx.test.espresso.core)
    androidTestImplementation(libs.compose.ui.test.junit4)
    debugImplementation(libs.compose.ui.tooling)
    debugImplementation(libs.compose.ui.test.manifest)
}
