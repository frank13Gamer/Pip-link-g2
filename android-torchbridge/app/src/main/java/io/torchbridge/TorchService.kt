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

/**
 * Tiny HTTP server on 127.0.0.1:8081 that switches the rear LED on and off with CameraManager.setTorchMode.
 *   GET /status             -> {"app":"torchbridge","torch":true,"on":false}
 *   GET /torch?on=1|0|toggle -> same JSON after the change
 * It only listens on loopback, so only apps on this phone (such as the Even app's WebView) can reach it.
 */
class TorchService : Service() {
    private lateinit var cm: CameraManager
    private var camId: String? = null
    private var server: ServerSocket? = null
    @Volatile private var torchOn = false

    private val torchCb = object : CameraManager.TorchCallback() {
        override fun onTorchModeChanged(cameraId: String, enabled: Boolean) {
            if (cameraId == camId) torchOn = enabled
        }
    }

    override fun onCreate() {
        super.onCreate()
        cm = getSystemService(CAMERA_SERVICE) as CameraManager
        camId = cm.cameraIdList.firstOrNull { id ->
            val c = cm.getCameraCharacteristics(id)
            c.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true &&
                c.get(CameraCharacteristics.LENS_FACING) == CameraCharacteristics.LENS_FACING_BACK
        }
        cm.registerTorchCallback(torchCb, null)
        goForeground()
        startServer()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_TOGGLE) applyTorch("on=toggle")
        return START_STICKY
    }

    override fun onDestroy() {
        runCatching { server?.close() }
        runCatching { cm.unregisterTorchCallback(torchCb) }
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun goForeground() {
        val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(NotificationChannel(CHANNEL, "TorchBridge", NotificationManager.IMPORTANCE_LOW))
        }
        val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL) else Notification.Builder(this)
        val n = b.setContentTitle("TorchBridge is running")
            .setContentText("Flashlight bridge on 127.0.0.1:$PORT")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        else startForeground(1, n)
    }

    private fun startServer() {
        Thread {
            try {
                val ss = ServerSocket(PORT, 8, InetAddress.getByName("127.0.0.1"))
                server = ss
                while (!ss.isClosed) {
                    val s = ss.accept()
                    Thread { handle(s) }.apply { isDaemon = true }.start()
                }
            } catch (_: Exception) { /* port busy or service stopped */ }
        }.apply { isDaemon = true }.start()
    }

    private fun applyTorch(query: String) {
        val id = camId ?: return
        val v = query.split('&').firstOrNull { it.startsWith("on=") }?.substringAfter("on=")
        val want = when (v) { "1", "true" -> true; "0", "false" -> false; else -> !torchOn }
        try { cm.setTorchMode(id, want); torchOn = want } catch (_: Exception) { /* camera busy in another app */ }
    }

    private fun json() = "{\"app\":\"torchbridge\",\"torch\":${camId != null},\"on\":$torchOn}"

    private fun handle(s: Socket) {
        s.use {
            s.soTimeout = 3000
            val reader = s.getInputStream().bufferedReader()
            val request = reader.readLine() ?: return
            while (true) { val l = reader.readLine() ?: break; if (l.isEmpty()) break } // skip headers
            val parts = request.split(" ")
            val target = parts.getOrNull(1) ?: "/"
            val path = target.substringBefore('?')
            val query = target.substringAfter('?', "")
            val body: String? = when {
                parts.getOrNull(0) == "OPTIONS" -> ""
                path == "/status" -> json()
                path == "/torch" -> { applyTorch(query); json() }
                else -> null
            }
            val payload = (body ?: "{\"error\":\"not found\"}").toByteArray()
            val head = "HTTP/1.1 ${if (body == null) "404 Not Found" else "200 OK"}\r\n" +
                "Content-Type: application/json\r\n" +
                "Access-Control-Allow-Origin: *\r\n" +
                "Access-Control-Allow-Methods: GET, OPTIONS\r\n" +
                "Access-Control-Allow-Headers: *\r\n" +
                "Access-Control-Allow-Private-Network: true\r\n" +
                "Content-Length: ${payload.size}\r\nConnection: close\r\n\r\n"
            s.getOutputStream().apply { write(head.toByteArray()); write(payload); flush() }
        }
    }

    companion object {
        const val PORT = 8081
        const val CHANNEL = "torchbridge"
        const val ACTION_TOGGLE = "io.torchbridge.TOGGLE"
    }
}
