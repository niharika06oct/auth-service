# Default Android optimization rules are applied via proguard-android-optimize.txt.
# Keep rules below cover the libraries we use that need reflection.

# --- Kotlinx Serialization ---
# Serializers are generated as inner classes called "$serializer".
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class **$$serializer { *; }
-keepclasseswithmembers class * {
    @kotlinx.serialization.SerialName <methods>;
}
-keep, includedescriptorclasses class com.authservice.demo.android.**$$serializer { *; }
-keepclassmembers class com.authservice.demo.android.** {
    *** Companion;
}
-keepclasseswithmembers class com.authservice.demo.android.** {
    kotlinx.serialization.KSerializer serializer(...);
}

# --- Retrofit ---
-keepattributes Signature, Exceptions
-keep,allowshrinking,allowobfuscation interface retrofit2.Call
-keep,allowobfuscation,allowshrinking class retrofit2.Response
-dontwarn retrofit2.**

# --- OkHttp ---
-dontwarn okhttp3.**
-dontwarn okio.**

# --- Hilt ---
-keep class dagger.hilt.** { *; }
-keep class * extends dagger.hilt.android.internal.managers.** { *; }
-keep class * extends androidx.lifecycle.ViewModel { *; }

# --- Coroutines ---
-dontwarn kotlinx.coroutines.flow.**

# --- ZXing ---
-keep class com.google.zxing.** { *; }
-dontwarn com.google.zxing.**

# --- Firebase ---
-dontwarn com.google.firebase.**
-keep class com.google.firebase.** { *; }
