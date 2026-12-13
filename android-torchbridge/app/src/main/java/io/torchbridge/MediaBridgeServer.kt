package io.torchbridge

import android.util.Base64
import android.util.Log
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.InputStream
import java.net.ServerSocket
import java.net.Socket
import java.security.MessageDigest
import java.util.concurrent.CopyOnWriteArraySet

/** Minimal loopback WebSocket server; pairing is required before accepting each upgrade. */
object MediaBridgeServer {
    const val PORT = 8082
    private const val TAG = "RobcoMedia"
    private const val PROTOCOL = "robco.v1"
    private const val MAGIC = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
    private val clients = CopyOnWriteArraySet<Client>()
    private val writer = java.util.concurrent.Executors.newSingleThreadExecutor()
    @Volatile private var server: ServerSocket? = null
    val enabled get() = server != null
    @Volatile var status: String = "stopped"
        private set

    @Synchronized fun start(code: String) {
        if (enabled) return
        val listener = ServerSocket()
        server = listener
        status = "starting"
        Thread({
            try {
                listener.bind(java.net.InetSocketAddress("127.0.0.1", PORT), 8)
                if (server === listener) status = "listening"
                while (server === listener) {
                    val socket = listener.accept()
                    Thread({ accept(socket, listener, code) }, "robco-client").apply { isDaemon = true; start() }
                }
            } catch (e: Exception) {
                synchronized(this) {
                    if (server === listener) {
                        stop()
                        status = "media port unavailable"
                        Log.e(TAG, "Media socket failed", e)
                    }
                }
            } finally { runCatching { listener.close() } }
        }, "robco-websocket").apply { isDaemon = true; start() }
    }

    @Synchronized fun stop() {
        val previous = server
        server = null
        status = "stopped"
        runCatching { previous?.close() }
        clients.forEach { it.close() }
    }

    // Media callbacks run on Android's main thread. Never write sockets there.
    fun publish(snapshot: Snapshot) {
        if (clients.isEmpty()) return
        val recipients = clients.toList()
        writer.execute {
            val text = snapshot.toJson()
            recipients.forEach { it.send(text) }
        }
    }

    private fun accept(socket: Socket, listener: ServerSocket, code: String) {
        socket.use { s ->
            try {
                s.soTimeout = 5000
                val input = BufferedInputStream(s.getInputStream())
                val output = BufferedOutputStream(s.getOutputStream())
                val request = readHeaders(input) ?: return
                if (server !== listener || !request.startsWith("GET / HTTP/1.1")) { httpError(output, 404, "Not Found"); return }
                val headers = request.lineSequence().drop(1).mapNotNull {
                    val i = it.indexOf(':'); if (i < 0) null else it.substring(0, i).trim().lowercase() to it.substring(i + 1).trim()
                }.toMap()
                if (!headers["upgrade"].equals("websocket", ignoreCase = true) ||
                    headers["sec-websocket-version"] != "13") {
                    httpError(output, 400, "Bad Request")
                    return
                }
                val protocol = headers["sec-websocket-protocol"].orEmpty().split(',').map { it.trim() }
                val key = protocol.firstOrNull { it.startsWith("robco.") }?.removePrefix("robco.")
                if (key == null || key != code) { httpError(output, 401, "Unauthorized"); return }
                val wsKey = headers["sec-websocket-key"] ?: run { httpError(output, 400, "Bad Request"); return }
                val accept = Base64.encodeToString(MessageDigest.getInstance("SHA-1").digest((wsKey + MAGIC).toByteArray(Charsets.US_ASCII)), Base64.NO_WRAP)
                val acceptedProtocol = if (PROTOCOL in protocol) PROTOCOL else "robco.$key"
                output.write(("HTTP/1.1 101 Switching Protocols\r\n" +
                    "Upgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: $accept\r\n" +
                    "Sec-WebSocket-Protocol: $acceptedProtocol\r\n\r\n").toByteArray(Charsets.US_ASCII))
                output.flush()
                s.soTimeout = 0
                val client = Client(s, input, output)
                synchronized(this) {
                    if (server !== listener) return
                    clients.add(client)
                }
                client.send(MediaSessionListener.currentSnapshot().toJson())
                client.readLoop()
            } catch (e: Exception) { Log.d(TAG, "WebSocket closed: ${e.message}") }
        }
    }



    private fun readHeaders(input: InputStream): String? {
        val bytes = ArrayList<Byte>(4096)
        var matched = 0
        while (bytes.size < 8192) {
            val b = input.read()
            if (b < 0) return null
            bytes.add(b.toByte())
            matched = when {
                matched == 0 && b == 13 -> 1
                matched == 1 && b == 10 -> 2
                matched == 2 && b == 13 -> 3
                matched == 3 && b == 10 -> 4
                b == 13 -> 1
                else -> 0
            }
            if (matched == 4) return bytes.toByteArray().toString(Charsets.US_ASCII)
        }
        return null
    }

    private fun httpError(output: BufferedOutputStream, code: Int, message: String) {
        val body = "{\"error\":\"$message\"}"
        output.write("HTTP/1.1 $code $message\r\nConnection: close\r\nContent-Type: application/json\r\nContent-Length: ${body.toByteArray().size}\r\n\r\n$body".toByteArray(Charsets.US_ASCII))
        output.flush()
    }

    private class Client(private val socket: Socket, private val input: InputStream, private val output: BufferedOutputStream) {
        private val writeLock = Any()
        fun send(text: String) = runCatching {
            val payload = text.toByteArray(Charsets.UTF_8)
            synchronized(writeLock) {
                output.write(0x81)
                when {
                    payload.size < 126 -> output.write(payload.size)
                    payload.size <= 0xffff -> { output.write(126); output.write(payload.size ushr 8); output.write(payload.size and 255) }
                    else -> { output.write(127); for (shift in 56 downTo 0 step 8) output.write((payload.size.toLong() ushr shift).toInt() and 255) }
                }
                output.write(payload); output.flush()
            }
        }.onFailure { close() }

        fun readLoop() {
            try {
                while (!socket.isClosed) {
                    val first = input.read(); if (first < 0) break
                    val second = input.read(); if (second < 0) break
                    val opcode = first and 0x0f
                    val masked = (second and 0x80) != 0
                    if (!masked || (first and 0x80) == 0) break
                    var length = (second and 0x7f).toLong()
                    if (length == 126L) length = ((readByte() shl 8) or readByte()).toLong()
                    else if (length == 127L) { length = 0; repeat(8) { length = (length shl 8) or readByte().toLong() } }
                    if (length < 0 || length > 4096) break
                    val mask = if (masked) ByteArray(4) { readByte().toByte() } else null
                    val payload = ByteArray(length.toInt())
                    var offset = 0
                    while (offset < payload.size) { val n = input.read(payload, offset, payload.size - offset); if (n < 0) throw java.io.EOFException(); offset += n }
                    if (mask != null) payload.indices.forEach { payload[it] = (payload[it].toInt() xor mask[it % 4].toInt()).toByte() }
                    when (opcode) {
                        8 -> { sendControl(8, payload); break }
                        9 -> if (payload.size <= 125) sendControl(10, payload) else break
                        1 -> {
                            val json = runCatching { JSONObject(payload.toString(Charsets.UTF_8)) }.getOrNull() ?: continue
                            if (!enabled) break
                            if (!MediaSessionListener.handle(json)) send(JSONObject().put("error", "No active session or unsupported command").put("app", "robco-link").put("version", 1).toString())
                        }
                        else -> break
                    }
                }
            } catch (_: Exception) { }
            finally { close() }
        }

        private fun readByte(): Int = input.read().also { if (it < 0) throw java.io.EOFException() }
        private fun sendControl(opcode: Int, data: ByteArray) = synchronized(writeLock) {
            output.write(0x80 or opcode); output.write(data.size); output.write(data); output.flush()
        }
        fun close() { clients.remove(this); runCatching { socket.close() } }
    }
}
