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
        // In-memory diagnostic categories only. Never retain the receipt URI.
        @Volatile var lastSend = "NO ATTEMPT"
            private set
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
    private var rooms = emptySet<String>()
    private class Failure(val code: String): Exception()
    private fun checkAccess(writing: Boolean) {
        accessError(enabled(),context.packageManager.resolveContentProvider("com.beeper.api",0) != null,
            granted(READ),granted(SEND),writing)?.let { throw Failure(it) }
    }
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
        checkAccess(false)
        val cursor = resolver.query(uri.build(),null,null,null,null) ?: throw Failure("QUERY_FAILED")
        cursor.use { c ->
            c.getColumnIndexOrThrow("roomId")
            while (result.length() < 40 && c.moveToNext()) {
                val id = c.value("roomId")
                if (!valid(id) || (room != null && id != room)) continue
                val row = JSONObject().put("roomId",id)
                    .put("timestamp",c.value("timestamp").toLongOrNull() ?: 0L)
                if (room == null) {
                    row.put("protocol",c.value("protocol").take(40)).put("title",c.value("title").take(120))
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

    private fun ids() = prefs.getString("beeperIds","").orEmpty().split(",").filter { it.isNotEmpty() }
    private fun confirmedIds() = prefs.getString("beeperConfirmed","").orEmpty().split(",")

    private fun send(input: JSONObject, room: String): Boolean {
        lastSend = "PREPARING"
        val id = input.optString("requestId")
        val text = input.opt("text") as? String ?: throw Failure("INVALID_TEXT")
        if (room != opened || room !in rooms) throw Failure("INVALID_ROOM")
        if (!input.optBoolean("confirmed") || !id.matches(Regex("[a-f0-9]{32}"))) throw Failure("INVALID_REQUEST")
        if (text.isBlank() || text.length > 320 || text.any { it.isISOControl() }) throw Failure("INVALID_TEXT")
        checkAccess(true)
        val uri = messages.buildUpon().encodedQuery(sendQuery(room,text)).build()
        val ids = ids()
        val sent = confirmedIds()
        val journal = reserve(ids,id) ?: throw Failure(if (id in sent) "ALREADY_ACCEPTED" else "UNKNOWN_SEND")
        fun record(entries: List<String>, confirmed: List<String>, rejected: String = "") = prefs.edit()
            .putString("beeperRejected",rejected)
            .putString("beeperIds",entries.joinToString(","))
            .putString("beeperConfirmed",confirmed.filter { it in entries }.joinToString(",")).commit()
        val client = resolver.acquireContentProviderClient(uri) ?: throw Failure("UNAVAILABLE")
        try {
            checkAccess(true)
            if (!record(journal,sent)) {
                record(ids,sent)
                throw Failure("STORAGE")
            }
            lastSend = SendState.IN_FLIGHT.name
            val result = try { client.insert(uri,null) }
                catch (_: SecurityException) { throw Failure("INSERT_SECURITY") }
                catch (_: IllegalArgumentException) { throw Failure("INSERT_ARGUMENT") }
                catch (_: android.os.RemoteException) { throw Failure("INSERT_REMOTE") }
                catch (_: Exception) { throw Failure("INSERT_EXCEPTION") }
            val error = if (result == null) "NULL_INSERT" else try {
                lastSend = "RECEIPT"
                val invalid = if (!result.isHierarchical) "MALFORMED_URI" else
                    shapeError(true,result.scheme,result.authority,result.getQueryParameters("messageId").size,
                        result.getQueryParameters("roomId").size)
                invalid ?: run {
                    val returned = result.getQueryParameter("roomId")
                    val message = result.getQueryParameter("messageId")
                    val roomState = when (returned) { null -> "ABSENT"; room -> "MATCH"; else -> "MISMATCH" }
                    lastSend = "ID " + (if (message.isNullOrBlank()) "MISSING" else "PRESENT") + " / ROOM " + roomState
                    receiptError(room,returned,message)
                }
            } catch (_: Exception) { "MALFORMED_URI" }
            when (outcome(error)) {
                SendState.REJECTED -> if (!record(ids,sent,id)) throw Failure("STORAGE")
                SendState.CONFIRMED_SENT -> if (!record(journal,sent + id)) throw Failure("POST_INSERT")
                else -> Unit
            }
            if (error != null) throw Failure(error)
        } finally {
            @Suppress("DEPRECATION")
            runCatching { client.release() }
        }
        return true
    }

    @Synchronized fun request(path: String, stream: InputStream, size: Int): String {
        val writing = path == "/beeper/send"
        if (writing) lastSend = "PREFLIGHT"
        fun fail(reason: String): String {
            if (writing) lastSend = "$lastSend / $reason"
            return JSONObject().put("error",reason).put("accepted",false).toString()
        }
        if (size !in 2..4096) return fail("INVALID_REQUEST")
        var accepted = false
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
                rooms = emptySet()
                unwatch()
                if (path != "/beeper/status") return fail(accessError(enabled(),found,read,write,writing) ?: "PROVIDER")
                return status.toString()
            }
            if (!watching) watching = runCatching {
                checkAccess(false)
                resolver.registerContentObserver(chats,true,observer)
            }.isSuccess
            if (closed) { unwatch(); return fail("DISABLED") }
            when (path) {
                "/beeper/status" -> if (input.has("requestId")) {
                    val id = input.optString("requestId")
                    if (!id.matches(Regex("[a-f0-9]{32}"))) throw Failure("INVALID_REQUEST")
                    val state = if (prefs.getString("beeperRejected","") == id) SendState.REJECTED
                        else lookup(ids(),confirmedIds(),id)
                    status.put("sendState",state.name)
                } else Unit
                "/beeper/chats" -> {
                    opened = null
                    rooms = emptySet()
                    val list = rows(null,input.optBoolean("preview"))
                    rooms = (0 until list.length()).map { list.getJSONObject(it).getString("roomId") }.toSet()
                    status.put("rows",list)
                }
                "/beeper/messages", "/beeper/send" -> {
                    if (!writing) opened = null
                    val room = input.optString("roomId")
                    if (!valid(room) || room !in rooms) throw Failure("INVALID_ROOM")
                    if (path.endsWith("/messages")) {
                        status.put("rows",rows(room,false))
                        opened = room
                    }
                    else {
                        accepted = send(input,room)
                        status.put("accepted",accepted)
                    }
                }
                else -> return fail("Unknown action")
            }
            if (!writing) checkAccess(false)
            status.put("lastRefresh",last).toString()
        } catch (e: Failure) { fail(e.code) }
          catch (_: SecurityException) {
              fail(accessError(enabled(),true,granted(READ),granted(SEND),writing) ?: "PROVIDER_SECURITY")
          }
          catch (_: Exception) { fail(if (accepted) "POST_INSERT" else if (writing) "PREPARE_FAILED" else "QUERY_FAILED") }
    }
}
