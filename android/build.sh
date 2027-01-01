#!/bin/bash
# Packs docs/ (run `npx vite build` first) into android/out/Bhai-Log-Karachi.apk, using only the Android SDK tools.
# Needs JAVA_HOME (JDK 17 or newer) and ANDROID_HOME (build-tools 36.0.0, platform android-36).
# The signing key is made once in android/keys and never goes into git. Keep it: updates must be signed with the same key.
set -e; cd "$(dirname "$0")"; export PATH="$JAVA_HOME/bin:$PATH"
T="$ANDROID_HOME/build-tools/36.0.0"; JAR="$ANDROID_HOME/platforms/android-36/android.jar"; B=out/tmp; CODE=${1:-1}; NAME=${2:-1.0}
rm -rf out/tmp; mkdir -p $B/classes $B/dex $B/assets/www keys
cp -r ../docs/. $B/assets/www/; rm -f $B/assets/www/.nojekyll
"$T/aapt2" compile --dir res -o $B/res.zip
"$T/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -A $B/assets -o $B/base.apk --min-sdk-version 26 --target-sdk-version 35 --version-code "$CODE" --version-name "$NAME" -0 webp -0 mp3 -0 woff2 -0 jpg -0 png $B/res.zip
javac -nowarn --release 11 -classpath "$JAR" -d $B/classes $(find src -name '*.java')
java -cp "$T/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib "$JAR" --output $B/dex $(find $B/classes -name '*.class')
(cd $B/dex && jar uf ../base.apk classes.dex)
"$T/zipalign" -f -P 16 4 $B/base.apk $B/aligned.apk
if [ ! -f keys/bhailog.jks ]; then
  (umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=\n' > keys/password.txt)
  keytool -genkeypair -keystore keys/bhailog.jks -storepass:file keys/password.txt -alias game -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Bhai Log Karachi"
fi
java -jar "$T/lib/apksigner.jar" sign --ks keys/bhailog.jks --ks-pass file:keys/password.txt --ks-key-alias game --out out/Bhai-Log-Karachi.apk $B/aligned.apk
rm -rf $B out/*.idsig; java -jar "$T/lib/apksigner.jar" verify --verbose out/Bhai-Log-Karachi.apk | head -8; ls -l out
