package io.torchbridge

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.os.Build
import android.os.IBinder
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket

import android.content.Context
import org.json.JSONObject
import java.util.concurrent.FutureTask
import android.os.Handler
import android.os.Looper
import java.util.UUID

fun Context.pairingCode(): String {
    val prefs = getSharedPreferences("bridge", Context.MODE_PRIVATE)
    return prefs.getString("code", null) ?: UUID.randomUUID().toString().replace("-", "").take(12).also {
        prefs.edit().putString("code", it).apply()
    }
}

class TorchService : Service() {
    private val beeper by lazy { Beeper(this) }
    private lateinit var cm: CameraManager
    private var camId: String? = null
    private val main = Handler(Looper.getMainLooper())
    private val speech = OfflineSpeech(this, main)
    private val finder by lazy { PhoneFinder(this, main) }
    private val compass by lazy { FieldCompass(this, main) }
    private var ownsLight = false
    private val autoOff = Runnable { if (ownsLight) setLight(false) }
    @Volatile private var stopping = false
    @Volatile private var server: ServerSocket? = null

    @Volatile private var torchOn = false

    private val torchCb = object : CameraManager.TorchCallback() {
        override fun onTorchModeChanged(cameraId: String, enabled: Boolean) {
            if (cameraId == camId) {
                torchOn = enabled
                if (!enabled) ownsLight = false
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        cm = getSystemService(CAMERA_SERVICE) as CameraManager
        goForeground()
        camId = runCatching { cm.cameraIdList.firstOrNull { id ->
            val c = cm.getCameraCharacteristics(id)
            c.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true &&
                c.get(CameraCharacteristics.LENS_FACING) == CameraCharacteristics.LENS_FACING_BACK
        } }.getOrNull()
        runCatching { cm.registerTorchCallback(torchCb, null) }
        startServer()
        MediaBridgeServer.start(pairingCode())
        MediaSessionListener.currentInstance()?.refreshIfConnected()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {

        if (intent?.action == ACTION_TOGGLE) setLight(!torchOn)
        if (intent?.action == ACTION_RING) finder.ring()
        if (intent?.action == ACTION_SPEECH && Build.VERSION.SDK_INT >= 31) {
            speech.enabled = true
            try { goForeground() } catch (_: SecurityException) {
                speech.stop()
                android.widget.Toast.makeText(this, "Check microphone access and reopen ROB-CO Link", android.widget.Toast.LENGTH_LONG).show()
            }
        }

        return START_NOT_STICKY
    }

    @Synchronized override fun onDestroy() {
        beeper.close()
        stopping = true
        speech.stop()
        getSystemService(NotificationManager::class.java).cancel(32)
        MediaBridgeServer.stop()
        MediaSessionListener.currentInstance()?.refreshIfConnected()
        main.removeCallbacksAndMessages(null)
        workers.shutdownNow()
        finder.stop()
        compass.stop()
        if (ownsLight) setLight(false)
        runCatching { server?.close() }
        runCatching { cm.unregisterTorchCallback(torchCb) }
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun goForeground() {
        val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(NotificationChannel(CHANNEL, "ROB-CO Link", NotificationManager.IMPORTANCE_LOW))
        }
        val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL) else Notification.Builder(this)
        val n = b.setContentTitle("ROB-CO Link is running")
            .setContentText(if (speech.enabled) "Media, utilities and offline push-to-talk" else "Media and utilities on ports 8082 and 8081")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= 30) {
            val base = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
            val mic = if (speech.enabled) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else 0
            startForeground(1, n, base or mic)
        }
        else startForeground(1, n)
    }

    private val workers = java.util.concurrent.ThreadPoolExecutor(2, 3, 30, java.util.concurrent.TimeUnit.SECONDS,
        java.util.concurrent.ArrayBlockingQueue<Runnable>(6))

    private fun startServer() {
        Thread {
            try {
                val ss = ServerSocket(PORT, 8, InetAddress.getByName("127.0.0.1"))
                server = ss
                ss.use {
                    while (!stopping) {
                        val client = ss.accept()
                        runCatching { workers.execute { runCatching { handle(client) } } }.onFailure { client.close() }
                    }
                }
            } catch (_: Exception) { if (!stopping) stopSelf() }
        }.apply { isDaemon = true }.start()
    }

    @Synchronized private fun setLight(want: Boolean): Boolean {
        val id = camId ?: return false
        if (stopping && want) return false
        return runCatching {
            cm.setTorchMode(id, want)
            torchOn = want
            ownsLight = want
            main.removeCallbacks(autoOff)
            if (want) main.postDelayed(autoOff, 120000)
            true
        }.getOrDefault(false)
    }

    private fun field(action: String): String {
        val task = FutureTask {
            if (stopping) return@FutureTask "{}"
            val result = JSONObject()
            when (action) {
                "ring" -> result.put("ring", finder.ring())
                "heading", "map" -> {
                    compass.read()?.let { result.put("heading", it) }
                    if (action == "map") result.put("directions", MediaSessionListener.currentInstance()?.directions())
                }
                else -> result.put("message", FieldCamera.request(action)
                    ?: if (action == "stop") "No video running" else offerCamera())
            }
            result.toString()
        }
        main.post(task)
        return try { task.get(2500, java.util.concurrent.TimeUnit.MILLISECONDS) }
            catch (_: Exception) { task.cancel(false); "{}" }
    }

    private fun json() = "{\"app\":\"robco-link\",\"version\":2,\"torch\":${camId != null},\"on\":$torchOn}"

    private fun handle(s: Socket) {
        s.use {
            s.soTimeout = 2000
            // Keep binary bytes following the ASCII headers intact.
            val reader = s.getInputStream().buffered()
            fun header(): String? {
                val line = StringBuilder()
                while (line.length <= 8192) {
                    val b = reader.read()
                    if (b == -1) return null
                    if (b == 10) return line.toString().trimEnd('\r')
                    line.append(b.toChar())
                }
                return null
            }
            var size = 0
            var mime = ""
            val request = header()?.split(" ") ?: return
            val method = request.first()
            val target = request.getOrNull(1) ?: return
            var route = ""
            var code = ""
            var count = 0
            while (true) {
                val line = header() ?: return
                if (line.isEmpty()) break
                if (++count > 64) return
                when (line.substringBefore(':').lowercase()) {
                    "content-length" -> size = line.substringAfter(':').trim().toIntOrNull() ?: return
                    "content-type" -> mime = line.substringAfter(':').substringBefore(';').trim().lowercase()
                }
                if (line.substringBefore(':').equals("X-Pip-Route", true)) route = line.substringAfter(':').trim().take(4096)
                if (line.substringBefore(':').equals("X-Pip-Key", true)) code = line.substringAfter(':').trim()
            }
            val body = when {
                method == "OPTIONS" -> ""
                stopping || code != pairingCode() -> null
                method == "POST" && target.startsWith("/beeper/") && mime == "application/json" ->
                    beeper.request(target, reader, size)
                method == "POST" && target == "/capture" -> {
                    s.soTimeout = 10000
                    storeCapture(reader, size, mime)
                }
                method == "POST" && target == "/navigate" ->
                    RouteDesk.request(this, route)
                method == "GET" && target == "/status" -> json()
                method == "POST" && target == "/speech" -> speech.start()
                method == "GET" && target.startsWith("/speech/") -> speech.poll(target.removePrefix("/speech/"))
                method == "POST" && target in listOf("/ring", "/heading", "/map", "/camera/open", "/camera/photo", "/camera/video", "/camera/stop", "/camera/flip") ->
                    field(target.substringAfterLast('/'))
                method == "POST" && target == "/torch?on=1" && setLight(true) -> json()
                method == "POST" && target == "/torch?on=0" && setLight(false) -> json()
                else -> null
            }
            val payload = (body ?: "{\"error\":\"not found\"}").toByteArray()
            val head = "HTTP/1.1 ${if (body == null) "404 Not Found" else "200 OK"}\r\n" +
                "Cache-Control: no-store\r\n" +
                "Content-Type: application/json\r\n" +
                "Access-Control-Allow-Origin: *\r\n" +
                "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n" +
                "Access-Control-Allow-Headers: X-Pip-Key, X-Pip-Route, Content-Type\r\n" +
                "Access-Control-Allow-Private-Network: true\r\n" +
                "Content-Length: ${payload.size}\r\nConnection: close\r\n\r\n"
            s.getOutputStream().apply { write(head.toByteArray()); write(payload); flush() }
        }
    }

    companion object {
        const val PORT = 8081
        const val CHANNEL = "torchbridge"
        const val ACTION_SPEECH = "io.torchbridge.SPEECH"
        const val ACTION_RING = "io.torchbridge.RING"
        const val ACTION_TOGGLE = "io.torchbridge.TOGGLE"

    }
}
