plugins {
  id("com.android.application") version "8.13.2" apply false
  id("com.android.library") version "8.13.2" apply false
  id("org.jetbrains.kotlin.android") version "2.2.0" apply false
}

project(":runtime") {
  plugins.withId("com.android.library") {
    extensions.configure<com.android.build.gradle.LibraryExtension> {
      buildTypes.named("release") {
        externalNativeBuild.cmake.arguments += listOf(
          "-DCMAKE_C_FLAGS_RELWITHDEBINFO=-Os -flto=thin -g -DNDEBUG",
          "-DCMAKE_CXX_FLAGS_RELWITHDEBINFO=-Os -flto=thin -g -DNDEBUG",
        )
      }
    }
  }
}
