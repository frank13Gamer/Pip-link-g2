package io.torchbridge

internal fun accessError(enabled: Boolean, available: Boolean, read: Boolean, send: Boolean, writing: Boolean): String? = when {
    !enabled -> "DISABLED"
    !available -> "UNAVAILABLE"
    !read -> "READ_DENIED"
    writing && !send -> "SEND_DENIED"
    else -> null
}

internal fun receiptError(room: String, returned: String?, message: String?): String? = when {
    room != returned || message.isNullOrBlank() || message.any { it.isISOControl() } -> "BAD_RECEIPT"
    else -> null
}
