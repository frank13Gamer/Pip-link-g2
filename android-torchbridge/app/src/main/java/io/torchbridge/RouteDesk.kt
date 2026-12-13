package io.torchbridge

import android.app.*
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

/** Only the private loopback handler calls this. No key or route is written to storage. */
object RouteDesk {
    @Volatile var key = ""
    private fun status(text:String) = JSONObject().put("message",text).toString()

    fun request(ctx:Context, preview:Boolean, data:String):String = runCatching {
        val input = JSONObject(Uri.decode(data))
        val place = input.getString("destination").trim()
        if (place.isEmpty() || place.length > 180) return status("Check destination")
        val walking = input.getString("mode") == "walking"
        if (!preview) {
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
            return status("Tap the ROB-CO Link Maps notification")
        }
        val token = key
        if (token.isBlank()) return status("Enter a Google Routes key in ROB-CO Link")
        val location = JSONObject().put("latitude",input.getDouble("lat")).put("longitude",input.getDouble("lng"))
        val origin = JSONObject().put("location",JSONObject().put("latLng",location))
        val coords = place.split(',').map { it.trim().toDoubleOrNull() }
        val destination = if (coords.size == 2 && coords.all { it != null }) {
            val point = JSONObject().put("latitude",coords[0]).put("longitude",coords[1])
            JSONObject().put("location",JSONObject().put("latLng",point))
        } else JSONObject().put("address",place)
        val payload = JSONObject().put("origin",origin).put("destination",destination)
            .put("travelMode",if(walking) "WALK" else "DRIVE")
        val http = URL("https://routes.googleapis.com/directions/v2:computeRoutes").openConnection() as HttpsURLConnection
        try {
            http.instanceFollowRedirects = false
            http.connectTimeout = 4000
            http.readTimeout = 7000
            http.requestMethod = "POST"
            http.doOutput = true
            http.setRequestProperty("Content-Type","application/json")
            http.setRequestProperty("X-Goog-Api-Key",token)
            http.setRequestProperty("X-Goog-FieldMask","routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.warnings,routes.legs.steps.polyline.encodedPolyline,routes.legs.steps.navigationInstruction,routes.legs.steps.distanceMeters,routes.legs.steps.staticDuration")
            http.outputStream.use { it.write(payload.toString().toByteArray()) }
            if (http.responseCode != 200) return status("Google Routes HTTP "+http.responseCode+" • check API, billing and destination")
            val route = JSONObject(http.inputStream.bufferedReader().use { it.readText() })
                .optJSONArray("routes")?.optJSONObject(0) ?: return status("No route found")
            JSONObject().put("line",route.getJSONObject("polyline").getString("encodedPolyline"))
                .put("steps",route.optJSONArray("legs")?.optJSONObject(0)?.optJSONArray("steps"))
                .put("meters",route.getInt("distanceMeters")).put("duration",route.getString("duration"))
                .put("warnings",route.optJSONArray("warnings")).toString()
        } finally { http.disconnect() }
    }.getOrElse { status("Route unavailable • check network and destination") }
}
