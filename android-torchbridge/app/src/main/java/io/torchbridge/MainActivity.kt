package io.torchbridge

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/** One screen: start or stop the bridge, and test the flashlight by hand. */
class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)

        val pad = (16 * resources.displayMetrics.density).toInt()
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(pad, pad * 2, pad, pad) }
        root.addView(TextView(this).apply {
            textSize = 16f
            text = "TorchBridge lets the Pip-Boy plugin switch this phone's flashlight on and off.\n\n" +
                "It listens only on 127.0.0.1:${TorchService.PORT}, so only apps on this phone can reach it. " +
                "Start it, then enter this private code in Pip-Link under Utilities. Stop the bridge when finished.\n\nPairing code: ${pairingCode()}"
        })
        fun button(label: String, onClick: () -> Unit) =
            root.addView(Button(this).apply { text = label; setOnClickListener { onClick() } })

        button("Start bridge") {
            val i = Intent(this, TorchService::class.java)
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i) else startService(i)
        }
        root.addView(TextView(this).apply {
            text = "Offline voice uses this phone’s mic only when you press VOICE in Pip-Link. Requires Android 12+ and an installed US English speech pack. Stop the bridge to disable."
        })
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
        setContentView(android.widget.ScrollView(this).apply { addView(root) })
    }

    private fun enableSpeech() {
        if (Build.VERSION.SDK_INT >= 31) {
            startForegroundService(Intent(this, TorchService::class.java).setAction(TorchService.ACTION_SPEECH))
        }
    }

    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, results: IntArray) {
        super.onRequestPermissionsResult(code, permissions, results)
        if (code != 2) return
        if (results.firstOrNull() == PackageManager.PERMISSION_GRANTED) enableSpeech()
        else android.widget.Toast.makeText(this, "Microphone denied. Manual commands still work.", android.widget.Toast.LENGTH_LONG).show()
    }
}
