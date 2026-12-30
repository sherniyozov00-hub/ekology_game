#!/bin/bash
# Play Market uchun to'plam (AAB) yig'adi: dist/ -> build/Toza-ferma-<v>.aab. targetSdk 36 (Android 16) — Google 2026-yil 31-avgustdan shuni talab qiladi.
# Kerakli narsalar: aapt2, dalvik-exchange, JDK, android-34/android.jar (belgilar nomi uchun) va bundletool (https://github.com/google/bundletool/releases).
#   PLATFORMA=/yol/android-34/android.jar BUNDLETOOL=/yol/bundletool.jar ./tools/aab.sh 2.0
# Imzo: apk.sh bilan bir xil kalit (android/kalit). Play'da bu "yuklash kaliti" bo'ladi.
set -e
cd "$(dirname "$0")/.."
SDK=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}; W=build/aab; K=android/kalit; NOM=${1:-1.0}; KOD=${2:-$(git rev-list --count HEAD)}
[ -f "$PLATFORMA" ] && [ -f "$BUNDLETOOL" ] || { echo "PLATFORMA va BUNDLETOOL yo'llarini bering"; exit 1; }
[ -d build/apk/assets ] || ./tools/apk.sh "$NOM" "$KOD"
rm -rf $W; mkdir -p $W/res $W/gen $W/classes $W/stub $W/base/dex $W/base/manifest
# O'yin ekani va orqaga tugmasining eski tartibi: bu ikki belgi faqat yangi platformada bor
sed -e 's/android:targetSdkVersion="[0-9]*"/android:targetSdkVersion="36"/' -e 's/android:isGame="true"/android:isGame="true" android:appCategory="game" android:enableOnBackInvokedCallback="false"/' android/AndroidManifest.xml > $W/AndroidManifest.xml
aapt2 compile --dir android/res -o $W/res.zip
aapt2 link --proto-format -o $W/base.apk -I "$PLATFORMA" --manifest $W/AndroidManifest.xml --java $W/gen --auto-add-overlay --min-sdk-version 24 --target-sdk-version 36 --version-code "$KOD" --version-name "$NOM" $W/res.zip
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$SDK" -d $W/stub $(find android/stub -name '*.java')
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$SDK" -cp $W/stub -d $W/classes $(find android/java $W/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$W/base/dex/classes.dex $W/classes
(cd $W/base && unzip -qo ../base.apk && mv AndroidManifest.xml manifest/ && cp -r ../../apk/assets . && rm -f ../base.zip && zip -qr ../base.zip manifest dex res assets resources.pb)
echo '{"compression":{"uncompressedGlob":["assets/**.glb","assets/**.mp3"]}}' > $W/sozlama.json
O=build/Toza-ferma-$NOM.aab; rm -f "$O"; java -jar "$BUNDLETOOL" build-bundle --modules=$W/base.zip --config=$W/sozlama.json --output="$O" 2>/dev/null
jarsigner -keystore $K/toza-ferma.jks -storepass:file $K/parol.txt -sigalg SHA256withRSA -digestalg SHA-256 "$O" toza-ferma >/dev/null 2>&1
java -jar "$BUNDLETOOL" validate --bundle="$O" >/dev/null 2>&1 && echo "to'plam to'g'ri"; jarsigner -verify "$O" 2>/dev/null | grep -i verified
ls -la "$O"
