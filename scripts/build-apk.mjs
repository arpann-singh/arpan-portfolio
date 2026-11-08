#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const adminDir = path.resolve(rootDir, 'apps/admin');
const androidDir = path.resolve(adminDir, 'android');
const outputApkPath = path.resolve(androidDir, 'app/build/outputs/apk/release/app-release.apk');
const rootDestApkPath = path.resolve(rootDir, 'CreativeStudio-CMS-Admin.apk');

function resolveJavaHome() {
  if (process.env.JAVA_HOME && fs.existsSync(path.join(process.env.JAVA_HOME, 'bin/javac'))) {
    return process.env.JAVA_HOME;
  }
  const knownJdkPath = path.resolve(
    process.env.HOME || '',
    '.gradle/jdks/eclipse_adoptium-17-amd64-linux.2'
  );
  if (fs.existsSync(path.join(knownJdkPath, 'bin/javac'))) {
    return knownJdkPath;
  }
  // Try locating through which or standard paths
  try {
    const whichRes = spawnSync('which', ['javac'], { encoding: 'utf8' });
    if (whichRes.status === 0 && whichRes.stdout.trim()) {
      const real = fs.realpathSync(whichRes.stdout.trim());
      return path.resolve(path.dirname(real), '..');
    }
  } catch {
    // ignore
  }
  return null;
}

function resolveAndroidHome() {
  if (process.env.ANDROID_HOME && fs.existsSync(process.env.ANDROID_HOME)) {
    return process.env.ANDROID_HOME;
  }
  const standardSdkPath = path.resolve(process.env.HOME || '', 'Android/Sdk');
  if (fs.existsSync(standardSdkPath)) {
    return standardSdkPath;
  }
  return null;
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function buildApk() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🤖 Android CMS APK Automated Build');
  console.log(`⏰ Time: ${new Date().toLocaleTimeString()} · ${new Date().toLocaleDateString()}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const javaHome = resolveJavaHome();
  const androidHome = resolveAndroidHome();

  if (!javaHome) {
    console.error('❌ Error: JAVA_HOME JDK 17 could not be located.');
    process.exit(1);
  }
  if (!androidHome) {
    console.error('❌ Error: ANDROID_HOME SDK could not be located.');
    process.exit(1);
  }

  console.log(`☕ Java JDK: ${javaHome}`);
  console.log(`📱 Android SDK: ${androidHome}`);

  const env = {
    ...process.env,
    JAVA_HOME: javaHome,
    ANDROID_HOME: androidHome,
    PATH: `${path.join(javaHome, 'bin')}:${path.join(androidHome, 'platform-tools')}:${process.env.PATH || ''}`,
  };

  // 1. Export Android JavaScript Bundle & Assets
  console.log('\n📦 Step 1/2: Exporting React Native Hermes bundle…');
  const exportRes = spawnSync('pnpm', ['--filter', '@studio/admin', 'export:android'], {
    cwd: rootDir,
    env,
    stdio: 'inherit',
  });

  if (exportRes.status !== 0) {
    console.error('❌ Bundle export failed.');
    if (!isWatching) process.exit(exportRes.status || 1);
    return false;
  }

  // 2. Run Gradle AssembleRelease
  console.log('\n🔨 Step 2/2: Compiling Standalone APK with Gradle assembleRelease…');
  const gradlewPath = path.resolve(androidDir, 'gradlew');
  const gradleRes = spawnSync(gradlewPath, ['assembleRelease', '--no-daemon'], {
    cwd: androidDir,
    env,
    stdio: 'inherit',
  });

  if (gradleRes.status !== 0) {
    console.error('❌ Gradle build failed.');
    if (!isWatching) process.exit(gradleRes.status || 1);
    return false;
  }

  if (!fs.existsSync(outputApkPath)) {
    console.error(`❌ APK not found at expected path: ${outputApkPath}`);
    if (!isWatching) process.exit(1);
    return false;
  }

  // Copy APK to root directory for instant user access
  fs.copyFileSync(outputApkPath, rootDestApkPath);
  const stats = fs.statSync(rootDestApkPath);

  console.log('\n✨ APK BUILD COMPLETE! ✨');
  console.log(`📍 Output Location: ${rootDestApkPath}`);
  console.log(`📦 File Size: ${formatBytes(stats.size)} (${stats.size.toLocaleString()} bytes)`);
  console.log(`⏱️ Finished at: ${new Date().toLocaleTimeString()}\n`);
  return true;
}

const isWatching = process.argv.includes('--watch') || process.argv.includes('-w');

if (!isWatching) {
  await buildApk();
} else {
  console.log('👀 Watch mode enabled: Will rebuild APK automatically on code changes in apps/admin…\n');
  await buildApk();

  let debounceTimer = null;
  const watchDirs = [
    path.resolve(adminDir, 'app'),
    path.resolve(adminDir, 'components'),
    path.resolve(adminDir, 'hooks'),
    path.resolve(adminDir, 'services'),
  ];

  for (const dir of watchDirs) {
    if (fs.existsSync(dir)) {
      fs.watch(dir, { recursive: true }, (eventType, filename) => {
        if (!filename || filename.endsWith('~') || filename.includes('.git')) return;
        console.log(`\n📝 Change detected in ${filename} (${eventType})`);
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
          console.log('🔄 Triggering automated APK rebuild…');
          await buildApk();
        }, 1500);
      });
    }
  }

  // Keep process alive in watch mode
  await new Promise(() => {});
}
