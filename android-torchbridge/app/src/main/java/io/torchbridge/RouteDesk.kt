package io.torchbridge

import android.app.*
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import org.json.JSONObject

/** Only the private loopback handler calls this. No key or route is written to storage. */
object RouteDesk {
    private fun status(text:String) = JSONObject().put("message",text).toString()

    fun request(ctx:Context, data:String):String = runCatching {
        val input = JSONObject(Uri.decode(data))
        val place = input.getString("destination").trim()
        if (place.isEmpty() || place.length > 180) return status("Check destination")
        val walking = input.getString("mode") == "walking"
        val nm = ctx.getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 24 && !nm.areNotificationsEnabled()) return status("Allow ROB-CO Link notifications")
        val url = Uri.parse("https://www.google.com/maps/dir/").buildUpon()
            .appendQueryParameter("api","1").appendQueryParameter("destination",place)
            .appendQueryParameter("travelmode",if(walking) "walking" else "driving")
            .appendQueryParameter("dir_action","navigate").build()
        val intent = Intent(Intent.ACTION_VIEW,url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val maps = Intent(intent).setPackage("com.google.android.apps.maps")
        if (maps.resolveActivity(ctx.packageManager) != null) intent.setPackage("com.google.android.apps.maps")
        val tap = PendingIntent.getActivity(ctx,32,intent,PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx,TorchService.CHANNEL) else Notification.Builder(ctx)
        nm.notify(32,builder.setSmallIcon(android.R.drawable.ic_dialog_map)
            .setContentTitle("Pip-Link • Open Google Maps").setContentText("Tap to start directions")
            .setAutoCancel(true).setContentIntent(tap).build())
        status("Tap the ROB-CO Link Maps notification")
    }.getOrElse { status("Route unavailable • check network and destination") }
}
