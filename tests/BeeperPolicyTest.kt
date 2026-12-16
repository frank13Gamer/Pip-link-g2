package io.torchbridge

fun main() {
    for (read in listOf(true,false)) for (send in listOf(true,false)) {
        check(accessError(true,true,read,send,false) == if (read) null else "READ_DENIED")
        check(accessError(true,true,read,send,true) == when {
            !read -> "READ_DENIED"
            !send -> "SEND_DENIED"
            else -> null
        })
    }
    check(accessError(true,false,true,true,true) == "UNAVAILABLE")
    check(accessError(false,true,true,true,true) == "DISABLED")
    check(receiptError("a","a","id") == null)
    check(receiptError("a","b","id") != null)
    check(receiptError("a","a"," ") != null)
    check(receiptError("a",null,null) != null)
    check(receiptError("a",null,"id") == null)
    check(receiptError("a",null," ") == "MISSING_ID")
    check(receiptError("a","b","id") == "ROOM_MISMATCH")
    check(receiptError("a","a","id\n") == "BAD_RECEIPT")
    val journal = reserve(listOf("prior"),"current")!!
    check(reserve(journal,"current") == null)
    check(reserve(afterFailure(journal,"current",false),"current") == journal)
    check(reserve(afterFailure(journal,"current",true),"current") == null)
}
