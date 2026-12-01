import JSZip from 'jszip';

export async function downloadRawApkSourceBundle(): Promise<void> {
  const zip = new JSZip();
  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://localhost:3000';

  const packageJson = {
    name: 'tuan-tanah-tycoon-android',
    version: '1.0.0',
    private: true,
    description: 'Wrapper Android Capacitor untuk Tuan Tanah Tycoon 1.0 berbasis GPS',
    scripts: {
      'cap:init': 'npx cap add android',
      'cap:sync': 'npx cap sync android',
      'apk:debug': 'cd android && ./gradlew assembleDebug',
      'apk:release': 'cd android && ./gradlew assembleRelease',
    },
    dependencies: {
      '@capacitor/android': '^6.1.2',
      '@capacitor/cli': '^6.1.2',
      '@capacitor/core': '^6.1.2',
      '@capacitor/geolocation': '^6.0.1',
    },
  };

  const capacitorConfig = {
    appId: 'com.hyaraxart.tuantanahtycoon',
    appName: 'Tuan Tanah Tycoon 1.0',
    webDir: 'dist',
    server: {
      androidScheme: 'https',
      cleartext: true,
    },
    plugins: {
      Geolocation: {
        permissions: ['location'],
      },
    },
  };

  const androidManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Tuan Tanah Tycoon 1.0"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:usesCleartextTraffic="true"
        android:theme="@style/AppTheme">

        <activity
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"
            android:name=".MainActivity"
            android:label="Tuan Tanah Tycoon 1.0"
            android:theme="@style/AppTheme.NoActionBarLaunch"
            android:launchMode="singleTask"
            android:exported="true">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>
    </application>
</manifest>
`;

  const mainActivityJava = `package com.hyaraxart.tuantanahtycoon;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int LOCATION_PERMISSION_CODE = 2710;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Minta izin GPS otomatis saat aplikasi dibuka / diinstal
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                new String[]{
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                },
                LOCATION_PERMISSION_CODE
            );
        }

        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().getSettings().setGeolocationEnabled(true);
            this.bridge.getWebView().setWebChromeClient(new WebChromeClient() {
                @Override
                public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                    callback.invoke(origin, true, false);
                }
            });
        }
    }
}
`;

  const appBuildGradle = `apply plugin: 'com.android.application'

android {
    namespace "com.hyaraxart.tuantanahtycoon"
    compileSdk 34
    defaultConfig {
        applicationId "com.hyaraxart.tuantanahtycoon"
        minSdk 23
        targetSdk 34
        versionCode 1
        versionName "1.0.0"
    }
    buildTypes {
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}

dependencies {
    implementation fileTree(dir: 'libs', include: ['*.jar'])
    implementation 'androidx.appcompat:appcompat:1.6.1'
    implementation project(':capacitor-android')
}
`;

  const twaManifest = {
    packageId: 'com.hyaraxart.tuantanahtycoon.twa',
    host: originUrl.replace(/^https?:\/\//, ''),
    name: 'Tuan Tanah Tycoon 1.0',
    launcherName: 'TuanTanah',
    display: 'standalone',
    themeColor: '#07143A',
    backgroundColor: '#07143A',
    startUrl: '/',
    iconUrl: `${originUrl}/pwa-512x512.png`,
    maskableIconUrl: `${originUrl}/pwa-maskable-512x512.png`,
    enableNotifications: true,
    features: {
      locationDelegation: {
        enabled: true,
      },
    },
  };

  const readme = `# File Mentahan APK - Tuan Tanah Tycoon 1.0
Kredit: hyaraXart & Sandhy korompot

Paket ini berisi source mentahan proyek Android (Capacitor + izin GPS otomatis & konfigurasi TWA/Bubblewrap) untuk dikompilasi menjadi file \`.apk\` di ponsel Android.

## Cara Cepat 1: Instal Langsung Tanpa PC (PWA)
Buka aplikasi di Chrome Android, lalu ketuk **"Instal Aplikasi ke Layar Utama (PWA)"** di Pengaturan atau ikon titik tiga Chrome > **Tambahkan ke layar utama**. Aplikasi akan langsung terpasang seperti aplikasi native dengan dukungan GPS penuh.

## Cara 2: Build File .APK via Android Studio / Capacitor
1. Ekstrak file ZIP ini ke dalam folder proyek web Anda (yang sudah memiliki folder \`dist/\` dari hasil \`npm run build\`).
2. Jalankan di terminal:
   \`\`\`bash
   npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/geolocation
   npx cap add android
   \`\`\`
3. Salin \`android/app/src/main/AndroidManifest.xml\` dan \`MainActivity.java\` dari paket ini ke proyek Android Anda (sudah dilengkapi izin \`ACCESS_FINE_LOCATION\` & \`ACCESS_COARSE_LOCATION\` otomatis saat game dibuka).
4. Sinkronkan & build APK:
   \`\`\`bash
   npx cap sync android
   npx cap open android
   \`\`\`
   Di Android Studio pilih **Build > Build Bundle(s) / APK(s) > Build APK(s)**, atau jalankan:
   \`\`\`bash
   cd android && ./gradlew assembleDebug
   \`\`\`
   File APK siap pakai akan muncul di: \`android/app/build/outputs/apk/debug/app-debug.apk\`.

## Cara 3: Build APK Online dengan PWABuilder / Bubblewrap
Gunakan file \`twa-manifest.json\` yang disertakan di paket ini bersama URL aplikasi Anda melalui **PWABuilder.com** atau \`npx @bubblewrap/cli build\` (izin GPS \`locationDelegation\` sudah diaktifkan).
`;

  zip.file('package.json', JSON.stringify(packageJson, null, 2));
  zip.file('capacitor.config.json', JSON.stringify(capacitorConfig, null, 2));
  zip.file('twa-manifest.json', JSON.stringify(twaManifest, null, 2));
  zip.file('android/app/build.gradle', appBuildGradle);
  zip.file('android/app/src/main/AndroidManifest.xml', androidManifest);
  zip.file(
    'android/app/src/main/java/com/hyaraxart/tuantanahtycoon/MainActivity.java',
    mainActivityJava
  );
  zip.file('README-BUILD-APK.md', readme);

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'TuanTanahTycoon-APK-Mentahan.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}
