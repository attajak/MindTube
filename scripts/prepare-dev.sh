set -e

sed -i '' 's/com.attajak.mindtube/com.attajak.mindtube_dev/' app.config.ts
sed -i '' 's/MindTube/MindTube-dev/' app.config.ts
yes | bun expo prebuild -p android --clean --no-install
sed -i '' 's/release {/release {\
            signingConfig signingConfigs.debug/' android/app/build.gradle
