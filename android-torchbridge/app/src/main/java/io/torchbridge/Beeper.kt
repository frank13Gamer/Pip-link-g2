package io.torchbridge

import android.content.Context
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.database.Cursor
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject
import java.io.DataInputStream
import java.io.InputStream
import java.util.concurrent.atomic.AtomicLong

/** Experimental Android Content Provider. Only called after local pairing authentication. */
class Beeper(private val context: Context) {
    companion object {
        const val READ = "com.beeper.android.permission.READ_PERMISSION"
        const val SEND = "com.beeper.android.permission.SEND_PERMISSION"
    }
    private val prefs = context.getSharedPreferences("bridge", Context.MODE_PRIVATE)
    private val resolver = context.contentResolver
    private val chats = Uri.parse("content://com.beeper.api/chats")
    private val messages = Uri.parse("content://com.beeper.api/messages")
    private val revision = AtomicLong(System.currentTimeMillis())
    private val observer = object: ContentObserver(null) {
        override fun onChange(selfChange: Boolean) { revision.incrementAndGet() }
    }
    private var watching = false
    private var last = 0L
    @Volatile private var closed = false
    private var opened: String? = null
    private fun granted(name: String) = context.checkSelfPermission(name) == PackageManager.PERMISSION_GRANTED
    private fun enabled() = !closed && prefs.getBoolean("beeper",false)
    private fun unwatch() {
        if (watching) runCatching { resolver.unregisterContentObserver(observer) }
        watching = false
    }
    fun close() { closed = true; unwatch() }

    private fun Cursor.value(name: String): String {
        val i = getColumnIndex(name)
        return if (i < 0 || isNull(i)) "" else getString(i).orEmpty()
    }
    private fun valid(room: String) = room.isNotBlank() && room.length <= 512 &&
        room.none { it == ',' || it.isISOControl() }

    // A room filter is always encoded as a parameter, never used as a URI.
    private fun rows(room: String?, preview: Boolean): JSONArray {
        val uri = (if (room == null) chats else messages).buildUpon()
            .appendQueryParameter("limit","40")
        if (room != null) uri.appendQueryParameter("roomIds",room)
        val result = JSONArray()
        val cursor = resolver.query(uri.build(),null,null,null,null) ?: error("Unavailable")
        cursor.use { c ->
            c.getColumnIndexOrThrow("roomId")
            while (result.length() < 40 && c.moveToNext()) {
                val id = c.value("roomId")
                if (!valid(id) || (room != null && id != room)) continue
                val row = JSONObject().put("roomId",id).put("protocol",c.value("protocol").take(40))
                    .put("timestamp",c.value("timestamp").toLongOrNull() ?: 0L)
                if (room == null) {
                    row.put("title",c.value("title").take(120))
                        .put("unreadCount",c.value("unreadCount").toIntOrNull() ?: 0)
                    if (preview) row.put("messagePreview",c.value("messagePreview").take(100))
                } else {
                    val deleted = c.value("isDeleted") in listOf("1","true")
                    row.put("messageId",c.value("originalId").take(512))
                        .put("sender",c.value("displayName").take(100))
                        .put("isOutgoing",c.value("isSentByMe") in listOf("1","true"))
                        .put("isDeleted",deleted)
                        .put("text",if (deleted) "" else c.value("text_content").take(2000))
                }
                result.put(row)
            }
        }
        last = System.currentTimeMillis()
        return result
    }

    private fun send(input: JSONObject, room: String): Boolean {
        val id = input.getString("requestId")
        val text = input.getString("text")
        require(opened == room && input.getBoolean("confirmed") && id.matches(Regex("[a-f0-9]{32}")))
        require(text.isNotBlank() && text.length <= 320 && text.none { it.isISOControl() })
        // Reserve before insertion, including across restarts and ambiguous timeouts.
        // Store only random IDs, never recipients, drafts or transcripts.
        val ids = prefs.getString("beeperIds","").orEmpty().split(",")
        if (id in ids || !prefs.edit().putString("beeperIds",(ids.takeLast(99)+id).joinToString(",")).commit()) return false
        if (!enabled() || !granted(READ) || !granted(SEND)) return false
        val uri = messages.buildUpon().appendQueryParameter("roomId",room)
            .appendQueryParameter("text",text).build()
        val result = resolver.insert(uri,null) ?: return false
        return result.getQueryParameter("roomId") == room && !result.getQueryParameter("messageId").isNullOrBlank()
    }

    @Synchronized fun request(path: String, stream: InputStream, size: Int): String {
        fun fail(reason: String) = JSONObject().put("error",reason).toString()
        if (size !in 2..4096) return fail("Invalid request")
        return try {
            val data = ByteArray(size)
            DataInputStream(stream).readFully(data)
            val input = JSONObject(String(data,Charsets.UTF_8))
            val found = context.packageManager.resolveContentProvider("com.beeper.api",0) != null
            val read = granted(READ)
            val write = granted(SEND)
            val status = JSONObject().put("enabled",enabled()).put("available",found)
                .put("read",read).put("send",write).put("revision",revision.get()).put("lastRefresh",last)
            if (!enabled() || !found || !read) {
                opened = null
                unwatch()
                return status.toString()
            }
            if (!watching) watching = runCatching {
                resolver.registerContentObserver(chats,true,observer)
            }.isSuccess
            if (closed) { unwatch(); return fail("Stopped") }
            when (path) {
                "/beeper/status" -> Unit
                "/beeper/chats" -> status.put("rows",rows(null,input.optBoolean("preview")))
                "/beeper/messages", "/beeper/send" -> {
                    val room = input.getString("roomId")
                    require(valid(room))
                    if (path.endsWith("/messages")) {
                        opened = null
                        status.put("rows",rows(room,false))
                        opened = room
                    }
                    else status.put("accepted",write && send(input,room))
                }
                else -> return fail("Unknown action")
            }
            if (!enabled() || !granted(READ)) return fail("Permission changed")
            status.put("lastRefresh",last).toString()
        } catch (_: SecurityException) { fail("Check Beeper permissions") }
          catch (_: Exception) { fail("Beeper request failed") }
    }
}
