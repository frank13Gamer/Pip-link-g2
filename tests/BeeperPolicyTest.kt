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
    check(receiptError("a",null,"id") == "ROOM_ABSENT")
    check(receiptError("a",null," ") == "MISSING_ID")
    check(receiptError("a","b","id") == "ROOM_MISMATCH")
    check(receiptError("a","a","id\n") == "BAD_RECEIPT")
    val journal = reserve(listOf("prior"),"current")!!
    check(reserve(journal,"current") == null)
    check(reserve(afterFailure(journal,"current",false),"current") == journal)
    check(reserve(afterFailure(journal,"current",true),"current") == null)
    check(shapeError(false,null,null,0,0) == "MALFORMED_URI")
    check(shapeError(true,"content","com.beeper.api",2,1) == "MALFORMED_URI")
    check(shapeError(true,"content","com.beeper.api",1,1) == null)
    check(sendQuery("!a+b:c&d","A &+%/雪\n") == "roomId=!a%2Bb%3Ac%26d&text=A%20%26%2B%25%2F%E9%9B%AA%0A")
    check(lookup(journal,emptyList(),"other") == SendState.NOT_ATTEMPTED)
    check(lookup(journal,emptyList(),"current") == SendState.UNKNOWN)
    check(lookup(journal,listOf("current"),"current") == SendState.CONFIRMED_SENT)
    check(outcome("INSERT_EXCEPTION") == SendState.UNKNOWN)
    check(outcome("MISSING_ID") == SendState.UNKNOWN)
    check(outcome("NULL_INSERT") == SendState.REJECTED)
    check(outcome(null) == SendState.CONFIRMED_SENT)
}
