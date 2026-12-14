package io.torchbridge

import android.content.ComponentName
import android.content.Context
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.service.notification.NotificationListenerService
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import org.json.JSONObject

/** Reads media sessions only after the user enables notification access in Android settings. */
class MediaSessionListener : NotificationListenerService() {
    private val controllers = linkedMapOf<MediaController, MediaController.Callback>()
    private var manager: MediaSessionManager? = null
    private var current: MediaController? = null

    override fun onCreate() { super.onCreate(); instance = this }

    private val component by lazy { ComponentName(this, MediaSessionListener::class.java) }
    private val changes = MediaSessionManager.OnActiveSessionsChangedListener { refreshSessions() }

    override fun onListenerConnected() {
        super.onListenerConnected()
        manager = getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager
        refreshIfConnected()
    }

    override fun onListenerDisconnected() {
        clearSessions()
        manager = null
        super.onListenerDisconnected()
    }

    override fun onDestroy() {
        clearSessions()
        if (instance === this) instance = null
        super.onDestroy()
    }

    // Only the active Google Maps navigation notification, and only for a paired MAP request.
    fun directions(): String? {
        if (!MediaBridgeServer.enabled || !getSharedPreferences("bridge", 0).getBoolean("directions", false)) return null
        return runCatching {
            val extras = activeNotifications.firstOrNull {
                it.packageName == "com.google.android.apps.maps" &&
                    it.notification.category == android.app.Notification.CATEGORY_NAVIGATION && it.isOngoing
            }?.notification?.extras ?: return null
            listOf("android.title", "android.text", "android.subText").mapNotNull {
                extras.getCharSequence(it)?.toString()?.trim()?.takeIf { text -> text.isNotEmpty() }
            }.distinct().joinToString(" · ").take(240)
        }.getOrNull()
    }

    fun refreshIfConnected() {
        val sessions = manager ?: return
        if (!MediaBridgeServer.enabled || !isEnabled(this)) return clearSessions()
        if (!watching) {
            watching = runCatching {
                sessions.addOnActiveSessionsChangedListener(changes, component, Handler(Looper.getMainLooper()))
            }.isSuccess
        }
        refreshSessions()
    }

    private var watching = false

    @Synchronized private fun refreshSessions() {
        if (!MediaBridgeServer.enabled || !isEnabled(this)) {
            clearSessions()
            return
        }
        val active = try { manager?.getActiveSessions(component).orEmpty() }
            catch (e: Exception) { Log.w(TAG, "Active sessions unavailable", e); emptyList() }
        val alive = active.map { it.sessionToken }.toSet()
        controllers.keys.filter { it.sessionToken !in alive }.forEach { controller ->
            controllers.remove(controller)?.let { controller.unregisterCallback(it) }
        }
        active.forEach { controller ->
            if (controllers.keys.none { it.sessionToken == controller.sessionToken }) {
                val callback = object : MediaController.Callback() {
                    override fun onMetadataChanged(metadata: MediaMetadata?) { if (current?.sessionToken == controller.sessionToken) publishState() }
                    override fun onPlaybackStateChanged(state: PlaybackState?) { refreshSessions() }
                    override fun onAudioInfoChanged(info: MediaController.PlaybackInfo?) { publishState() }
                    override fun onSessionDestroyed() { refreshSessions() }
                }
                controllers[controller] = callback
                controller.registerCallback(callback)
            }
        }
        current = active.firstOrNull { it.playbackState?.state == PlaybackState.STATE_PLAYING } ?: active.firstOrNull()
        publishState()
    }

    @Synchronized private fun clearSessions() {
        if (watching) runCatching { manager?.removeOnActiveSessionsChangedListener(changes) }
        watching = false
        controllers.forEach { (controller, callback) -> runCatching { controller.unregisterCallback(callback) } }
        controllers.clear()
        current = null
        MediaBridgeServer.publish(Snapshot.empty())
    }

    @Synchronized private fun publishState() { MediaBridgeServer.publish(snapshot()) }

    // Only look up the app owning the selected session. Avoid a binder call on every position update.
    private var lastPackage: String? = null
    private var lastLabel: String? = null
    private fun sourceLabel(id: String): String? {
        if (lastPackage != id) {
            lastPackage = id
            lastLabel = runCatching {
                val info = packageManager.getApplicationInfo(id, 0)
                packageManager.getApplicationLabel(info).toString().take(64).takeUnless { it == id }
            }.getOrNull()
        }
        return lastLabel
    }

    @Synchronized fun snapshot(): Snapshot {
        val controller = current ?: return Snapshot.empty()
        val metadata = controller.metadata
        val playback = controller.playbackState
        val duration = metadata?.getLong(MediaMetadata.METADATA_KEY_DURATION)?.coerceAtLeast(0L) ?: 0L
        val position = playback?.let(::estimatedPosition) ?: 0L
        return Snapshot(
            title = (metadata?.getString(MediaMetadata.METADATA_KEY_TITLE)
                ?: metadata?.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE)).orEmpty().ifBlank { "No Track" },
            artist = (metadata?.getString(MediaMetadata.METADATA_KEY_ARTIST)
                ?: metadata?.getString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE)).orEmpty().ifBlank { "Unknown Artist" },
            isPlaying = playback?.state == PlaybackState.STATE_PLAYING,
            position = if (duration > 0) position.coerceAtMost(duration) else position, duration = duration,
            volume = AudioVolume.percent(this), sourceApp = controller.packageName, sourceLabel = sourceLabel(controller.packageName),
            speed = playback?.playbackSpeed ?: 0f,
        )
    }

    @Synchronized fun execute(command: JSONObject): Boolean {
        val type = command.optString("type")
        if (!MediaBridgeServer.enabled || !isEnabled(this)) return false
        val controller = current ?: return false
        val playback = controller.playbackState
        val controls = controller.transportControls
        when (type) {
            "play_pause" -> {
                val actions = playback?.actions ?: 0L
                if (playback?.state == PlaybackState.STATE_PLAYING) {
                    if (actions and (PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE) == 0L) return false
                    controls.pause()
                } else {
                    if (actions and (PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PLAY_PAUSE) == 0L) return false
                    controls.play()
                }
            }
            "next" -> if ((playback?.actions ?: 0L) and PlaybackState.ACTION_SKIP_TO_NEXT != 0L) controls.skipToNext() else return false
            "prev" -> if ((playback?.actions ?: 0L) and PlaybackState.ACTION_SKIP_TO_PREVIOUS != 0L) controls.skipToPrevious() else return false
            "seek" -> {
                if ((playback?.actions ?: 0L) and PlaybackState.ACTION_SEEK_TO == 0L) return false
                val seconds = command.optInt("seconds", Int.MIN_VALUE)
                if (seconds == Int.MIN_VALUE || seconds !in -300..300 || seconds == 0) return false
                val currentPosition = playback?.let(::estimatedPosition) ?: 0L
                val duration = controller.metadata?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0L
                val next = (currentPosition + seconds * 1000L).coerceAtLeast(0L).let { if (duration > 0) it.coerceAtMost(duration) else it }
                controls.seekTo(next)
            }
            "volume" -> {
                val delta = command.optInt("delta", 0)
                if (delta !in -1..1 || delta == 0) return false
                if (!AudioVolume.adjust(this, delta)) return false
            }
            else -> return false
        }
        publishState()
        return true
    }

    private fun estimatedPosition(playback: PlaybackState): Long {
        val age = (SystemClock.elapsedRealtime() - playback.lastPositionUpdateTime).coerceAtLeast(0L)
        return (playback.position + if (playback.state == PlaybackState.STATE_PLAYING && playback.lastPositionUpdateTime > 0 && playback.position >= 0) (age * playback.playbackSpeed).toLong() else 0L).coerceAtLeast(0L)
    }

    companion object {
        const val TAG = "RobcoMedia"
        @Volatile private var instance: MediaSessionListener? = null
        fun isEnabled(context: Context): Boolean = runCatching {
            val enabled = android.provider.Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners").orEmpty()
            enabled.split(':').mapNotNull { ComponentName.unflattenFromString(it) }
                .any { it.packageName == context.packageName && it.className == MediaSessionListener::class.java.name }
        }.getOrDefault(false)
        fun currentInstance(): MediaSessionListener? = instance
        fun currentSnapshot(): Snapshot = instance?.snapshot() ?: Snapshot.empty()
        fun handle(command: JSONObject): Boolean {
            if (command.optString("type") in listOf("ui_visible", "ui_hidden")) {
                MediaBridgeServer.publish(currentSnapshot())
                return true
            }
            return instance?.execute(command) ?: false
        }
    }
}

data class Snapshot(
    val title: String, val artist: String, val isPlaying: Boolean, val position: Long, val duration: Long,
    val volume: Int?, val sourceApp: String?, val speed: Float, val sourceLabel: String? = null,
) {
    fun toJson(): String = JSONObject().put("app", "robco-link").put("version", 1)
        .put("title", title).put("artist", artist).put("isPlaying", isPlaying)
        .put("speed", speed.toDouble()).put("position", position).put("duration", duration)
        .apply { volume?.let { put("volume", it) }; sourceApp?.let { put("sourceApp", it) }; sourceLabel?.let { put("sourceLabel", it) } }.toString()

    companion object {
        fun empty() = Snapshot("No Track", "Unknown Artist", false, 0, 0, null, null, 0f)
    }
}
