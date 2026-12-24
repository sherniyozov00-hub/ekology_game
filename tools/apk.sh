#!/bin/bash
# Android ilovasini yig'adi: dist/ -> APK. Gradle va internet kerak emas.
# Kerakli paketlar (Ubuntu): aapt apksigner zipalign dalvik-exchange libandroid-23-java, JDK
# Imzo kaliti: android/kalit/toza-ferma.jks va parol.txt. Ular GitHub'ga qo'yilmaydi. Kalit yo'qolsa, eski ilovaning ustiga yangilab bo'lmaydi.
set -e
cd "$(dirname "$0")/.."
SDK=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}; W=build/apk; K=android/kalit
NOM=${1:-1.0}; KOD=${2:-$(git rev-list --count HEAD)}
npx tsc --noEmit -p . && npx vite build
rm -rf $W; mkdir -p $W/assets $W/gen $W/classes $W/stub
sed -e 's/env(safe-area-inset-left)/var(--chap,0px)/g; s/env(safe-area-inset-right)/var(--ong,0px)/g; s/width=device-width,initial-scale=1/width=device-width,initial-scale=1,viewport-fit=cover/' dist/index.html > $W/assets/index.html
cp dist/models.glb $W/assets/
if [ -d dist/music ]; then cp -r dist/music $W/assets/; fi
aapt package -f -m -J $W/gen -M android/AndroidManifest.xml -S android/res -I "$SDK" -A $W/assets -0 glb -0 mp3 -0 arsc --version-code "$KOD" --version-name "$NOM" -F $W/xom.apk
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$SDK" -d $W/stub $(find android/stub -name '*.java')
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$SDK" -cp $W/stub -d $W/classes $(find android/java $W/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$W/classes.dex $W/classes
(cd $W && aapt add xom.apk classes.dex >/dev/null)
zipalign -f -p 4 $W/xom.apk $W/tekis.apk
if [ ! -f $K/toza-ferma.jks ]; then
  mkdir -p $K; openssl rand -hex 16 > $K/parol.txt
  keytool -genkeypair -keystore $K/toza-ferma.jks -storetype PKCS12 -storepass:file $K/parol.txt -alias toza-ferma -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Toza ferma, C=UZ" 2>/dev/null
fi
apksigner sign --ks $K/toza-ferma.jks --ks-pass file:$K/parol.txt --out "build/Toza-ferma-$NOM.apk" $W/tekis.apk
apksigner verify --verbose "build/Toza-ferma-$NOM.apk" | head -6
ls -la "build/Toza-ferma-$NOM.apk"
