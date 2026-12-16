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
    returned != null && room != returned -> "ROOM_MISMATCH"
    else -> null
}

// The journal contains random request IDs only. Uncertain attempts survive restart.
internal fun reserve(ids: List<String>, id: String): List<String>? =
    if (id in ids) null else ids.filter { it.isNotEmpty() }.takeLast(99) + id

internal fun afterFailure(ids: List<String>, id: String, attempted: Boolean): List<String> =
    if (attempted) ids else ids - id
