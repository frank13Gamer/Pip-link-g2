package io.torchbridge

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.graphics.Typeface
import android.graphics.Color

/** One screen: start or stop the bridge, and test the flashlight by hand. */
class MainActivity : Activity() {
    private lateinit var permissionsView: TextView
    private val beeperPermissions = listOf(Beeper.READ, Beeper.SEND)
    private fun permissionState(name: String): String = try {
        val info = packageManager.getPackageInfo(packageName, PackageManager.GET_PERMISSIONS)
        if (info.requestedPermissions?.contains(name) != true) "NOT DECLARED"
        else {
            packageManager.getPermissionInfo(name,0)
            if (checkSelfPermission(name) == PackageManager.PERMISSION_GRANTED) "GRANTED" else "DENIED"
        }
    } catch (_: Exception) { "UNKNOWN" }

    private fun showPermissions() {
        val available = packageManager.resolveContentProvider("com.beeper.api",0) != null
        permissionsView.text = "PROVIDER  " + (if (available) "AVAILABLE" else "UNAVAILABLE") +
            "\nREAD  " + permissionState(Beeper.READ) + "   SEND  " + permissionState(Beeper.SEND) +
            "\nLAST SEND  " + Beeper.lastSend +
            "\nREAD alone allows inbox access. If blocked, open app settings → Permissions. Check integration access in Beeper too."
    }
    private var accessState: TextView? = null
    private lateinit var bridgeState: TextView
    private lateinit var player: TextView
    private val refresh = object : Runnable {
        override fun run() {
            bridgeState.text = "RADIO  /  " + MediaBridgeServer.status.uppercase()
            val track = MediaSessionListener.currentSnapshot()
            player.text = when {
                !MediaBridgeServer.enabled -> "Start the bridge to connect Pip-Link."
                !MediaSessionListener.isEnabled(this@MainActivity) -> "Enable media access for RADIO."
                track.sourceApp == null -> "Waiting for an active player"
                else -> listOf(track.title, track.artist,
                    (if (track.isPlaying) "▶ " else "Ⅱ ") + clock(track.position) +
                    if (track.duration > 0) " / " + clock(track.duration) else ""
                ).joinToString("\n")
            }
            bridgeState.postDelayed(this, 1000)
        }
    }
    private fun clock(ms: Long) = "%d:%02d".format(ms / 60000, ms / 1000 % 60)

    override fun onPause() {
        bridgeState.removeCallbacks(refresh)
        super.onPause()
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)

        val pad = (16 * resources.displayMetrics.density).toInt()
        val green = Color.rgb(153, 255, 158)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad * 2, pad, pad)
        }
        fun button(label: String, onClick: () -> Unit) =
            root.addView(Button(this).apply {
                text = label
                typeface = Typeface.MONOSPACE
                setTextColor(green)
                backgroundTintList = android.content.res.ColorStateList.valueOf(Color.rgb(19, 61, 36))
                setOnClickListener { onClick() }
            })
        fun line(label: String, size: Float = 15f) = TextView(this).apply {
            text = label
            textSize = size
            typeface = Typeface.MONOSPACE
            setTextColor(green)
            setPadding(0, pad / 2, 0, pad / 2)
            root.addView(this)
        }
        line("ROB-CO LINK  //  3.11", 23f)
        line("INV > UTILS  /  ${pairingCode()}", 18f)
        line("Keep this code private. Notification access lets RADIO read active media sessions. MAP directions require separate opt-in.")
        accessState = line("")
        bridgeState = line("")
        player = line("", 16f)
        button("Enable media access") {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }
        button("Start ROB-CO Link") {
            val i = Intent(this, TorchService::class.java)
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i) else startService(i)
        }
        line("PHONE UTILITIES  //  LOCAL")
        button("Allow flashlight and camera") {
            requestPermissions(arrayOf(Manifest.permission.CAMERA), 3)
        }
        button("Open remote camera") {
            val service = Intent(this, TorchService::class.java)
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(service) else startService(service)
            startActivity(Intent(this, FieldCamera::class.java))
        }
        val prefs = getSharedPreferences("bridge", MODE_PRIVATE)
        fun option(key: String, title: String) {
            root.addView(android.widget.CheckBox(this).apply {
                text = title
                setTextColor(green)
                isChecked = prefs.getBoolean(key, false)
                setOnCheckedChangeListener { _, checked -> prefs.edit().putBoolean(key, checked).apply() }
            })
        }
        line("MESSAGES • Experimental. Paired clients can read chats and send text. Enable access in Beeper and Android settings.")
        option("beeper", "Enable Beeper for paired clients")
        permissionsView = line("")
        fun settings() = startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            android.net.Uri.parse("package:$packageName")))
        button("Allow Beeper read and send") {
            showPermissions()
            val missing = beeperPermissions.filter { permissionState(it) == "DENIED" }
            val ask = missing.filter { !prefs.getBoolean("asked:$it",false) || shouldShowRequestPermissionRationale(it) }
            when {
                !prefs.getBoolean("beeper",false) -> android.widget.Toast.makeText(this,"Enable Beeper first",0).show()
                ask.isNotEmpty() -> requestPermissions(ask.toTypedArray(),4)
                missing.isNotEmpty() -> settings()
                else -> showPermissions()
            }
        }
        button("Open Android app settings") { settings() }
        option("directions", "Share Google Maps navigation notification text with paired MAP")
        line("MAPS • Manage API keys in Pip-Link → SYSTEM → KEYS. Google Maps handoff needs no key.")
        option("loud", "Loud finder • raise alarm volume and pause Do Not Disturb for up to 8 seconds")
        button("Allow Do Not Disturb access") {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
        }
        button("Enable offline voice") {
            if (Build.VERSION.SDK_INT < 31) {
                android.widget.Toast.makeText(this, "Android 12 or later required", android.widget.Toast.LENGTH_LONG).show()
            } else if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 2)
            } else enableSpeech()
        }
        button("Stop bridge") { stopService(Intent(this, TorchService::class.java)) }
        button("Test flashlight (toggle)") {
            val i = Intent(this, TorchService::class.java).setAction(TorchService.ACTION_TOGGLE)
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i) else startService(i)
        }
        button("Test phone finder") {
            val i = Intent(this, TorchService::class.java).setAction(TorchService.ACTION_RING)
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i) else startService(i)
        }
        setContentView(android.widget.ScrollView(this).apply { setBackgroundColor(Color.rgb(5, 20, 13)); addView(root) })
    }

    override fun onResume() {
        super.onResume()
        showPermissions()
        val enabled = MediaSessionListener.isEnabled(this)
        accessState?.text = if (enabled) "Media access: enabled" else "Media access: off — enable it to find active players"
        refresh.run()
        MediaSessionListener.currentInstance()?.refreshIfConnected()
    }

    private fun enableSpeech() {
        if (Build.VERSION.SDK_INT >= 31) {
            startForegroundService(Intent(this, TorchService::class.java).setAction(TorchService.ACTION_SPEECH))
        }
    }

    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, results: IntArray) {
        super.onRequestPermissionsResult(code, permissions, results)
        if (code == 4) {
            val prefs = getSharedPreferences("bridge", MODE_PRIVATE)
            for ((name,result) in permissions.zip(results.toTypedArray())) {
                if (name in beeperPermissions)
                    prefs.edit().putBoolean("asked:$name",result != PackageManager.PERMISSION_GRANTED).apply()
            }
            showPermissions()
            return
        }
        if (code != 2) return
        if (results.firstOrNull() == PackageManager.PERMISSION_GRANTED) enableSpeech()
        else android.widget.Toast.makeText(this, "Microphone denied. Manual commands still work.", android.widget.Toast.LENGTH_LONG).show()
    }
}
