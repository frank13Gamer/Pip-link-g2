package io.torchbridge

import android.app.*
import android.content.Context
import android.content.Intent
import android.hardware.*
import android.media.*
import android.os.*
import org.json.JSONObject
import kotlin.math.*

/** Only listen while a paired HUD is polling. No inferred heading from acceleration alone. */
class FieldCompass(context: Context, private val main: Handler) : SensorEventListener {
    private val sensors = context.getSystemService(SensorManager::class.java)
    private val vector = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
    private var listening = false
    private var heading: Double? = null
    private val expire = Runnable { stop() }

    fun read(): Double? {
        val sensor = vector ?: return null
        if (!listening) listening = sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI, main)
        main.removeCallbacks(expire)
        main.postDelayed(expire, 4000)
        return heading
    }

    fun stop() {
        sensors.unregisterListener(this)
        listening = false
        heading = null
    }

    override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) {
        if (accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE) heading = null
    }

    override fun onSensorChanged(event: SensorEvent) {
        if (!listening || event.accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE) return
        val r = FloatArray(9)
        SensorManager.getRotationMatrixFromVector(r, event.values)
        // Top edge for flat portrait phones. Rear camera direction in an upright mount.
        val upright = abs(r[7]) > 0.8f
        val east = if (upright) -r[2] else r[1]
        val north = if (upright) -r[5] else r[4]
        heading = (Math.toDegrees(atan2(east.toDouble(), north.toDouble())) + 360) % 360
    }
}

/** Alarm audio works independently of ring volume. System-wide changes require explicit opt-in. */
class PhoneFinder(private val ctx: Context, private val main: Handler) {
    private val audio = ctx.getSystemService(AudioManager::class.java)
    private val policy = ctx.getSystemService(NotificationManager::class.java)
    private var previousVolume: Int? = null
    private var previousFilter: Int? = null
    private var sound: Ringtone? = null
    private val silence = Runnable { stop() }

    fun stop() {
        main.removeCallbacks(silence)
        runCatching { sound?.stop() }
        sound = null
        previousVolume?.let {
            runCatching {
                if (audio.getStreamVolume(AudioManager.STREAM_ALARM) == audio.getStreamMaxVolume(AudioManager.STREAM_ALARM))
                    audio.setStreamVolume(AudioManager.STREAM_ALARM, it, 0)
            }
        }
        previousFilter?.let {
            runCatching {
                if (policy.currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_ALL)
                    policy.setInterruptionFilter(it)
            }
        }
        previousVolume = null
        previousFilter = null
    }

    fun ring(): Boolean {
        stop()
        return try {
            val tone = RingtoneManager.getRingtone(ctx, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)) ?: return false
            sound = tone
            tone.audioAttributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
            if (ctx.getSharedPreferences("bridge", 0).getBoolean("loud", false)) {
                runCatching {
                    val filter = policy.currentInterruptionFilter
                    if (policy.isNotificationPolicyAccessGranted && filter > NotificationManager.INTERRUPTION_FILTER_ALL) {
                        previousFilter = filter
                        policy.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL)
                    }
                }
                runCatching {
                    previousVolume = audio.getStreamVolume(AudioManager.STREAM_ALARM)
                    audio.setStreamVolume(AudioManager.STREAM_ALARM, audio.getStreamMaxVolume(AudioManager.STREAM_ALARM), 0)
                }
            }
            tone.play()
            main.postDelayed(silence, 8000)
            true
        } catch (_: Exception) { stop(); false }
    }
}

// Android restricts background activity launches. Hand the foreground transition to the user.
fun Context.offerCamera(): String {
    val manager = getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= 24 && !manager.areNotificationsEnabled()) return "Open camera in ROB-CO Link"
    val channel = "camera"
    if (Build.VERSION.SDK_INT >= 26)
        manager.createNotificationChannel(NotificationChannel(channel, "Camera requests", NotificationManager.IMPORTANCE_HIGH))
    val launch = PendingIntent.getActivity(this, 7, Intent(this, FieldCamera::class.java), PendingIntent.FLAG_IMMUTABLE)
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, channel) else Notification.Builder(this)
    manager.notify(7, builder.setSmallIcon(android.R.drawable.ic_menu_camera).setContentTitle("ROB-CO Link • Camera")
        .setContentText("Tap to open the visible remote viewfinder").setAutoCancel(true).setContentIntent(launch).build())
    return "Tap camera alert on phone"
}
