package io.torchbridge

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import org.json.JSONObject
import java.util.UUID

/** One foreground, user-triggered utterance. Keep recognizer calls on the main thread. */
class OfflineSpeech(private val context: Context, private val main: Handler) {
    @Volatile var enabled = false
    private var session: String? = null
    private var result: String? = null
    private var ready = false
    private var recognizer: SpeechRecognizer? = null
    private val deadline = Runnable { session?.let { finish(it, error("Speech timed out")) } }
    private val expire = Runnable { clear() }

    private fun error(reason: String) = JSONObject().put("error", reason).toString()

    @Synchronized fun start(): String {
        if (Build.VERSION.SDK_INT < 31) return error("Offline speech requires Android 12 or later")
        if (!enabled) return error("Enable offline voice in TorchBridge")
        if (session != null && result == null) return error("Microphone busy")
        clear()
        val id = UUID.randomUUID().toString()
        session = id
        main.post { listen(id) }
        return JSONObject().put("session", id).toString()
    }

    @Synchronized fun poll(id: String): String {
        if (session != id) return error("Speech request expired")
        val answer = result ?: return JSONObject().put("ready", ready).toString()
        clear()
        return answer
    }

    @Synchronized private fun clear() {
        main.removeCallbacks(expire)
        session = null
        result = null
        ready = false
    }

    @Synchronized fun stop() {
        enabled = false
        main.removeCallbacks(deadline)
        clear()
        recognizer?.destroy()
        recognizer = null
    }

    @Synchronized private fun finish(id: String, answer: String) {
        if (session != id || result != null) return
        result = answer
        main.removeCallbacks(deadline)
        main.postDelayed(expire, 5000)
        recognizer?.destroy()
        recognizer = null
    }

    @Synchronized private fun listen(id: String) {
        if (session != id || Build.VERSION.SDK_INT < 31) return
        if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            finish(id, error("Allow microphone access in TorchBridge"))
            return
        }
        try {
            if (!SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
                finish(id, error("No on-device recognizer. Check English speech pack"))
                return
            }
            val sr = SpeechRecognizer.createOnDeviceSpeechRecognizer(context)
            recognizer = sr
            sr.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    synchronized(this@OfflineSpeech) { if (session == id) ready = true }
                }
                override fun onResults(results: Bundle?) {
                    val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.trim()
                    val score = results?.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES)?.firstOrNull()
                    finish(id, if (text.isNullOrEmpty()) error("No speech recognized")
                        else JSONObject().put("text", text).put("uncertain", score != null && score >= 0 && score < 0.65f).toString())
                }
                override fun onError(code: Int) {
                    val message = when (code) {
                        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Allow microphone access in TorchBridge"
                        SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE, SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED -> "Install the English US speech pack"
                        SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "No speech recognized"
                        SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "Microphone busy"
                        else -> "On-device speech failed ($code)"
                    }
                    finish(id, error(message))
                }
                override fun onBeginningOfSpeech() {}
                override fun onEndOfSpeech() {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onPartialResults(results: Bundle?) {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
            main.postDelayed(deadline, 12000)
            sr.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US")
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            })
        } catch (_: Exception) {
            finish(id, error("Cannot start on-device speech. Check microphone and speech pack"))
        }
    }
}
