# MSG · Beeper on Android

Experimental integration for [#38](https://github.com/frank13Gamer/Pip-link-g2/issues/38). Android provider queries and inserts still need a live device check.

## Connect

1. Install Beeper, sign in and check that the conversations you expect are visible. Enable provider access in Beeper where available.
2. In ROB-CO Link 3.12, enable Beeper for paired clients and tap **Allow Beeper read and send**. Inspect the separate READ and SEND results. READ alone keeps the inbox usable. UNKNOWN can mean Android cannot find the permission definition. NOT DECLARED means the helper manifest lacks it. If blocked, open Android app settings → Permissions and check Beeper integration access. Return to ROB-CO to refresh. Check Android app permissions if either was denied. Turn off the integration in the helper to block further access.
3. Start the helper. Pair under **INV → UTILS** in Even. Choose **MSG → OPEN INBOX**. RADIO can stay off.

<img src="images/messages-browser.png" width="320" alt="Beeper settings and quick replies in the standalone Chromium editor">

*Chromium at 390 px. The standalone editor can save preferences. It cannot connect to Beeper.*

## When messages load

[0.22.1](https://github.com/frank13Gamer/Pip-link-g2/issues/38#issuecomment-7719049320) starts the client only when you select **OPEN INBOX**. Browsing the MSG settings makes no Beeper requests. **REFRESH INBOX** reloads an open inbox. Choose a conversation to fetch its history.

Leaving MSG on both screens or backgrounding the page stops checks, cancels outstanding reads and clears the conversation list, history and review. An already confirmed send can finish. Check Beeper before retrying. A draft stays in memory for its original chat until discarded, sent, unpaired or the page exits. Open that chat again and review before sending.

## Read and reply

The inbox sorts up to 40 recent chats with unread conversations first. Open one to fetch up to 40 messages, newest first. Select a long message and swipe to read more. Each message is limited to 2,000 characters. Deleted or non-text content has a placeholder. The phone and G2 share the selected room and draft.

- Set previews to PRIVATE (default indicator), OFF (omit preview) or FULL (show text). Opening a room displays its contents. Settings also store up to eight quick replies of 120 characters each. Avoid sensitive templates.
- REFRESH CHAT reads the room again. Optional 30-second checks watch changes reported by the chats observer while an opened inbox or conversation is visible. STALE means refresh manually. The provider may miss changes. Recheck in Beeper before relying on old data.
- Type a short reply on the phone, choose a template or select VOICE REPLY. Voice follows the saved offline or cloud setting. Cloud speech transmits recorded audio to the selected provider. Dictation creates a draft and never executes a spoken command.
- Review the destination and all pages of the text. CANCEL / EDIT lets you correct it on the phone. Discard a draft before dictating again or switching recipients. Only CONFIRM SEND requests a normal text message, up to 320 characters. No quoting, reactions or attachments.
- After a failure open the original room and choose **CHECK LAST SEND**. This reads the helper journal without inserting anything. **REFRESH CHAT** fetches recent messages. Check Beeper itself too. An accepted insert does not guarantee delivery.
- A rejected insert can be retried by refreshing the chat, reviewing the retained draft and confirming again. An unknown result, a missing record or an empty chat is insufficient evidence for a resend. Keep the draft until you can establish what happened. Discarding or changing it can create a new request ID.

## Local interface and privacy

The [adapter](../android-torchbridge/app/src/main/java/io/torchbridge/Beeper.kt) follows the [provider reference](https://developers.beeper.com/android/content-providers/api-reference) and [permission guide](https://developers.beeper.com/android/content-providers/integration-guide). It uses the fixed com.beeper.api authority, observes chats only and encodes the room and text as insert parameters. The TypeScript client uses paired JSON POST requests to /beeper/status, /beeper/chats, /beeper/messages and /beeper/send on the existing loopback HTTP service. Requests are limited to 4 KiB.

Enable only on a trusted phone. Anyone with the pairing code and local access could read or send while enabled. Loopback HTTP does not authenticate the server to Pip-Link. History and drafts stay in memory and are cleared on page exit or pairing changes. Pip-Link stores preferences and quick replies in the save. The helper stores random request IDs separately. Neither logs message text. Beeper and any selected speech service have their own data policies.

## Diagnosing a reply in 3.12

Start with [the send report](https://github.com/frank13Gamer/Pip-link-g2/issues/51). Check **SYSTEM → API MANAGER → CHECK BEEPER ACCESS**. Open ROB-CO Link and compare the provider, READ and SEND lines. If Beeper is missing or UNKNOWN appears, check that the installed Beeper version exposes its integration. Use **Allow Beeper read and send** after enabling access. The helper rechecks Android grants on return and after permission result 4. Android controls whether a dialog appears.

For an optional local audit, inspect `adb shell dumpsys package io.torchbridge` for versionName 3.12, versionCode 16, and both com.beeper.android.permission.READ_PERMISSION and com.beeper.android.permission.SEND_PERMISSION under requested and granted permissions. Check `adb shell pm list permissions -f` for their definitions. Compare with `aapt2 dump permissions ROB-CO-Link-3.12-test.apk`. Do not post full dumps.

## Provider audit for #51

Reviewed the [API Reference](https://developers.beeper.com/android/content-providers/api-reference/) and [Integration Guide](https://developers.beeper.com/android/content-providers/integration-guide/) on December 17, 2026. The authenticated loopback POST endpoints use the following Android operations.

| Client call | Android contract and documentation |
| --- | --- |
| /beeper/status | [Permissions](https://developers.beeper.com/android/content-providers/integration-guide/#permissions) and [Debug checklist](https://developers.beeper.com/android/content-providers/integration-guide/#debug-checklist). Declare and request com.beeper.android.permission.READ_PERMISSION and com.beeper.android.permission.SEND_PERMISSION independently. READ gates queries. Sending also needs SEND. The manifest queries authority com.beeper.api for Android package visibility. Resolving that authority checks provider discovery. The guide’s com.beeper.android package check is diagnostic. Neither proves access. Optional requestId reads local state only. |
| /beeper/chats | [List chats](https://developers.beeper.com/android/content-providers/api-reference/#list-chats). Query content://com.beeper.api/chats?limit=40. Require roomId. Read title, protocol, unreadCount, timestamp and optionally messagePreview for FULL. |
| /beeper/messages | [List messages](https://developers.beeper.com/android/content-providers/api-reference/#list-messages). Query content://com.beeper.api/messages?limit=40&roomIds= with one encoded ID. Reject comma lists and filter every row by required roomId. Optional originalId, displayName, timestamp, isSentByMe, isDeleted and text_content. The message column table reviewed did not list protocol, so the room supplies it. Both queries use null projection, selection, arguments and sort order. Close cursors after use. Missing optional values default to empty, zero or false. |
| /beeper/send | [Send message](https://developers.beeper.com/android/content-providers/api-reference/#send-message). Require the opened room from the latest inbox and explicit confirmation. Insert into content://com.beeper.api/messages with null values and roomId and text encoded once as UTF-8. The editor normalizes line breaks to spaces. The helper rejects raw controls. The encoding test covers newline independently. |
| Changes | [Change notifications](https://developers.beeper.com/android/content-providers/integration-guide/#change-notifications). Observe content://com.beeper.api/chats only, increment a revision and unregister on shutdown or lost access. Refresh a room explicitly. |

The [Quick Start](https://developers.beeper.com/android/content-providers/) reads messageId alone. The full reference specifies both roomId and messageId. A missing room stays unconfirmed pending evidence from the installed version. LAST SEND reports stage and presence or match only. MALFORMED_URI, MISSING_ID, BAD_RECEIPT, ROOM_ABSENT and ROOM_MISMATCH remain distinct.

The helper keeps up to 100 random request IDs and confirmation flags plus the most recent rejection. Preflight failures occur before insertion. IN_FLIGHT reserves an ID durably as UNKNOWN until a matching receipt marks it CONFIRMED_SENT. Older reservations remain unknown. A direct ContentProviderClient insert distinguishes an explicit null (REJECTED, reservation released) from a binder exception (INSERT_REMOTE, reservation kept). INSERT_SECURITY, INSERT_ARGUMENT, INSERT_EXCEPTION and invalid receipts also keep the reservation. A lost client response can be checked against the same ID. No automatic retry occurs. The journal does not survive clearing helper data and the editor loses draft IDs on page exit. Never share chats, IDs, receipts or raw logs.
