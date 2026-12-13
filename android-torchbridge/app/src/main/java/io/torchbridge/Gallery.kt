package io.torchbridge

import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.provider.MediaStore
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.util.UUID
import org.json.JSONObject

// One authenticated, size-limited WebView capture. Never accept a client path or filename.
fun Context.storeCapture(input: InputStream, size: Int, mime: String): String {
    val ext = when (mime) {
        "image/jpeg" -> "jpg"
        "video/webm" -> "webm"
        "video/mp4" -> "mp4"
        else -> return """{"error":"Unsupported media"}"""
    }
    if (size !in 12..33554432) return """{"error":"Invalid size"}"""
    val name = "PIP_" + UUID.randomUUID() + "." + ext
    fun transfer(out: OutputStream) {
        val header = ByteArray(12)
        java.io.DataInputStream(input).readFully(header)
        val signature = header.take(4).map { it.toInt() and 255 }
        require(when (ext) {
            "jpg" -> signature.take(3) == listOf(255,216,255)
            "webm" -> signature == listOf(26,69,223,163)
            else -> String(header,4,4,Charsets.US_ASCII) == "ftyp"
        })
        out.write(header)
        var left = size - header.size
        val buffer = ByteArray(65536)
        while (left > 0) {
            val n = input.read(buffer, 0, minOf(buffer.size, left))
            require(n > 0)
            out.write(buffer, 0, n)
            left -= n
        }
    }
    return runCatching {
        val gallery = Build.VERSION.SDK_INT >= 29
        if (gallery) {
            val collection = if (ext == "jpg") MediaStore.Images.Media.EXTERNAL_CONTENT_URI else MediaStore.Video.Media.EXTERNAL_CONTENT_URI
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                put(MediaStore.MediaColumns.MIME_TYPE, mime)
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
            val uri = requireNotNull(contentResolver.insert(collection, values))
            try {
                requireNotNull(contentResolver.openOutputStream(uri)).use { transfer(it) }
                values.clear()
                values.put(MediaStore.MediaColumns.IS_PENDING, 0)
                check(contentResolver.update(uri, values, null, null) == 1)
            } catch (error: Exception) {
                contentResolver.delete(uri, null, null)
                throw error
            }
        } else {
            val file = File(requireNotNull(getExternalFilesDir(null)), name)
            try { file.outputStream().use { transfer(it) } }
            catch (error: Exception) { file.delete(); throw error }
        }
        JSONObject().put("saved",true).put("message", if (gallery) "Saved to gallery" else "Saved to app files").toString()
    }.getOrDefault("""{"error":"Save failed"}""")
}
