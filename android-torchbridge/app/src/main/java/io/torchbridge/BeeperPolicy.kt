package io.torchbridge

internal fun accessError(enabled: Boolean, available: Boolean, read: Boolean, send: Boolean, writing: Boolean): String? = when {
    !enabled -> "DISABLED"
    !available -> "UNAVAILABLE"
    !read -> "READ_DENIED"
    writing && !send -> "SEND_DENIED"
    else -> null
}

internal fun receiptError(room: String, returned: String?, message: String?): String? = when {
    message.isNullOrBlank() -> "MISSING_ID"
    message.any { it.isISOControl() } -> "BAD_RECEIPT"
    returned == null -> "ROOM_ABSENT"
    room != returned -> "ROOM_MISMATCH"
    else -> null
}

// The journal contains random request IDs only. Uncertain attempts survive restart.
internal fun reserve(ids: List<String>, id: String): List<String>? =
    if (id in ids) null else ids.filter { it.isNotEmpty() }.takeLast(99) + id

internal fun afterFailure(ids: List<String>, id: String, attempted: Boolean): List<String> =
    if (attempted) ids else ids - id

internal enum class SendState { NOT_ATTEMPTED, IN_FLIGHT, UNKNOWN, CONFIRMED_SENT, REJECTED }

// An explicit null from ContentProviderClient is Beeper's documented failure.
// A binder exception is different: the insert might already have committed.
internal fun outcome(code: String?): SendState = when (code) {
    null -> SendState.CONFIRMED_SENT
    "NULL_INSERT" -> SendState.REJECTED
    else -> SendState.UNKNOWN
}

internal fun lookup(ids: List<String>, confirmed: List<String>, id: String) = when {
    id !in ids -> SendState.NOT_ATTEMPTED
    id in confirmed -> SendState.CONFIRMED_SENT
    else -> SendState.UNKNOWN // Includes interrupted inserts and legacy 3.11 reservations.
}

internal fun sendQuery(room: String, text: String): String {
    fun encode(value: String) = java.net.URLEncoder.encode(value,"UTF-8")
        .replace("+","%20").replace("%21","!").replace("%27","'")
        .replace("%28","(").replace("%29",")").replace("%7E","~")
    return "roomId=" + encode(room) + "&text=" + encode(text)
}

internal fun shapeError(hierarchical: Boolean, scheme: String?, authority: String?, ids: Int, rooms: Int) =
    if (!hierarchical || scheme != "content" || authority != "com.beeper.api" || ids > 1 || rooms > 1)
        "MALFORMED_URI" else null
