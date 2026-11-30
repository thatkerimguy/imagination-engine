// Local Expo config plugin (OVERHAUL-07B), chained from with-android-polish.js. Zero new npm or .so
// dependencies: one small Kotlin legacy module, `KnVibration`, so the Settings "Test vibration"
// pulse reaches the motor on Android 13-16 and Settings can say WHY a phone stays still.
//   pulseTest()          VibratorManager.defaultVibrator + createWaveform(amplitudes 255) with
//                        VibrationAttributes USAGE_MEDIA on API 33+ (AudioAttributes USAGE_MEDIA on
//                        26-32, legacy pattern below 26). Resolves 'vibrated' | 'no-vibrator' | 'unsupported'.
//   getVibrationStatus() { hasVibrator, ringerMode: normal|vibrate|silent|unknown, hapticEnabled, dnd }
const fs = require('fs');
const path = require('path');
const { withDangerousMod, withMainApplication } = require('expo/config-plugins');

const MARK = '// kn-android-vibration';

const moduleKt = (pkg) => `package ${pkg}

import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

${MARK}: Settings test pulse + honest vibration status (OVERHAUL-07B).
class KnVibrationModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  companion object {
    const val NAME = "KnVibration"
    private val TIMINGS = longArrayOf(0, 55, 75, 80)
    private val AMPS = intArrayOf(0, 255, 0, 255)
  }

  override fun getName(): String = NAME

  private fun vibrator(): Vibrator? =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      (ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }

  @ReactMethod
  fun pulseTest(promise: Promise) {
    val v = vibrator()
    if (v == null || !v.hasVibrator()) {
      promise.resolve("no-vibrator")
      return
    }
    try {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
        @Suppress("DEPRECATION")
        v.vibrate(TIMINGS, -1)
      } else {
        val amps = if (v.hasAmplitudeControl()) AMPS
          else intArrayOf(0, VibrationEffect.DEFAULT_AMPLITUDE, 0, VibrationEffect.DEFAULT_AMPLITUDE)
        val effect = VibrationEffect.createWaveform(TIMINGS, amps, -1)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          v.vibrate(effect, VibrationAttributes.Builder().setUsage(VibrationAttributes.USAGE_MEDIA).build())
        } else {
          val audio = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
          @Suppress("DEPRECATION")
          v.vibrate(effect, audio)
        }
      }
      Log.i(NAME, "pulseTest: waveform sent usage=MEDIA sdk=" + Build.VERSION.SDK_INT)
      promise.resolve("vibrated")
    } catch (e: Exception) {
      Log.w(NAME, "pulseTest failed", e)
      promise.resolve("unsupported")
    }
  }

  @ReactMethod
  fun getVibrationStatus(promise: Promise) {
    val audio = ctx.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
    val ringer = when (audio?.ringerMode) {
      AudioManager.RINGER_MODE_NORMAL -> "normal"
      AudioManager.RINGER_MODE_VIBRATE -> "vibrate"
      AudioManager.RINGER_MODE_SILENT -> "silent"
      else -> "unknown"
    }
    val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
    val dnd = nm != null && nm.currentInterruptionFilter > NotificationManager.INTERRUPTION_FILTER_ALL
    val haptic = Settings.System.getInt(ctx.contentResolver, Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) == 1
    promise.resolve(Arguments.createMap().apply {
      putBoolean("hasVibrator", vibrator()?.hasVibrator() == true)
      putString("ringerMode", ringer)
      putBoolean("hapticEnabled", haptic)
      putBoolean("dnd", dnd)
    })
  }
}
`;

const packageKt = (pkg) => `package ${pkg}

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

${MARK}: registers KnVibrationModule (legacy module via the New Architecture interop).
class KnVibrationPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == KnVibrationModule.NAME) KnVibrationModule(reactContext) else null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    mapOf(
      KnVibrationModule.NAME to ReactModuleInfo(
        KnVibrationModule.NAME, KnVibrationModule::class.java.name, false, false, false, false,
      ),
    )
  }
}
`;

function withVibrationPackage(config) {
  return withMainApplication(config, (cfg) => {
    const src = cfg.modResults.contents;
    if (!src.includes('KnVibrationPackage()')) {
      const anchor = /PackageList\(this\)\.packages\.apply \{/;
      if (!anchor.test(src)) throw new Error('android-vibration: getPackages anchor not found');
      cfg.modResults.contents = src.replace(
        anchor,
        (m) => `${m}\n          add(KnVibrationPackage())`,
      );
    }
    return cfg;
  });
}

function withVibrationSources(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const pkg = cfg.android && cfg.android.package;
      if (!pkg) throw new Error('android-vibration: expo.android.package is required');
      const dir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app/src/main/java',
        ...pkg.split('.'),
      );
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'KnVibrationModule.kt'), moduleKt(pkg));
      fs.writeFileSync(path.join(dir, 'KnVibrationPackage.kt'), packageKt(pkg));
      return cfg;
    },
  ]);
}

module.exports = function withAndroidVibration(config) {
  return withVibrationSources(withVibrationPackage(config));
};
module.exports.moduleKt = moduleKt;
module.exports.packageKt = packageKt;
