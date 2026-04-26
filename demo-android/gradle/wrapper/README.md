# Gradle wrapper

This directory normally contains `gradle-wrapper.jar` alongside `gradle-wrapper.properties`. The jar is a binary not committed in this scaffold.

To generate it, either:

- Open the project in Android Studio — it will run `./gradlew wrapper` on first sync and regenerate the jar against the version pinned in `gradle-wrapper.properties`.
- Or, from a machine with Gradle 8.10+ available, run:

  ```bash
  cd demo-android
  gradle wrapper --gradle-version 8.10.2 --distribution-type bin
  ```

After this step the wrapper is fully self-contained and `./gradlew` works without a system Gradle install.
