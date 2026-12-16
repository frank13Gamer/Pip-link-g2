plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "io.torchbridge"
    compileSdk = 34

    defaultConfig {
        applicationId = "io.torchbridge"
        minSdk = 23          // CameraManager.setTorchMode needs API 23
        targetSdk = 34
        versionCode = 15
        versionName = "3.11"
    }
    buildTypes { release { isMinifyEnabled = false } }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
