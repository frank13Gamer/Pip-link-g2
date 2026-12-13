@file:Suppress("DEPRECATION")
package io.torchbridge

import android.Manifest
import android.app.Activity
import android.content.ContentValues
import android.content.pm.PackageManager
import android.hardware.Camera
import android.media.*
import android.os.*
import android.provider.MediaStore
import android.view.*
import android.widget.*
import java.io.File

/** Only this visible, unlocked activity holds the camera. No microphone or background capture. */
class FieldCamera : Activity(), SurfaceHolder.Callback {
    companion object {
        private var active: FieldCamera? = null
        fun request(action: String): String? = active?.command(action)
    }
    private lateinit var surface: SurfaceView
    private lateinit var label: TextView
    private var lens = -1
    private var rotation = 90
    private fun info(id: Int) = Camera.CameraInfo().also { Camera.getCameraInfo(id, it) }
    private fun findLens(facing: Int) = (0 until Camera.getNumberOfCameras()).firstOrNull { info(it).facing == facing }
    private var camera: Camera? = null
    private var recorder: MediaRecorder? = null
    private var clip: File? = null
    private var snapping = false
    private val main = Handler(Looper.getMainLooper())

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(0xff05140d.toInt()) }
        label = TextView(this).apply { text = "ROB-CO  //  CAMERA"; setTextColor(0xff91ff92.toInt()); textSize = 19f; setPadding(24,32,24,32) }
        root.addView(label)
        surface = SurfaceView(this)
        root.addView(surface, LinearLayout.LayoutParams(-1, 0, 1f))
        surface.holder.addCallback(this)
        for ((title, action) in listOf("PHOTO" to "photo", "START SILENT VIDEO" to "video", "STOP VIDEO" to "stop", "FLIP CAMERA" to "flip"))
            root.addView(Button(this).apply { text = title; setOnClickListener { command(action) } })
        setContentView(root)
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(arrayOf(Manifest.permission.CAMERA), 1)
    }

    override fun onResume() { super.onResume(); active = this; open() }
    override fun onPause() { active = null; release(); super.onPause() }
    override fun surfaceCreated(holder: SurfaceHolder) = open()
    override fun surfaceDestroyed(holder: SurfaceHolder) = release()
    override fun surfaceChanged(holder: SurfaceHolder, format: Int, w: Int, h: Int) {}
    override fun onRequestPermissionsResult(code: Int, names: Array<out String>, results: IntArray) {
        super.onRequestPermissionsResult(code, names, results)
        open()
    }

    private fun open() {
        if (active !== this || camera != null || !surface.holder.surface.isValid) return
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            label.text = "Allow camera access in settings"
            return
        }
        try {
            if (lens < 0) lens = findLens(Camera.CameraInfo.CAMERA_FACING_BACK) ?: 0
            val spec = info(lens)
            val front = spec.facing == Camera.CameraInfo.CAMERA_FACING_FRONT
            val degrees = windowManager.defaultDisplay.rotation * 90
            rotation = (spec.orientation + (if (front) -degrees else degrees) + 360) % 360
            val preview = if (front) (360 - (spec.orientation + degrees) % 360) % 360
                          else (spec.orientation - degrees + 360) % 360
            camera = Camera.open(lens)
            camera!!.apply {
                setDisplayOrientation(preview)
                parameters = parameters.apply { setRotation(this@FieldCamera.rotation) }
                setPreviewDisplay(surface.holder)
                startPreview()
            }
            label.text = "READY  //  PHOTO OR SILENT VIDEO"
        } catch (_: Exception) { release(); label.text = "Camera unavailable • close other camera apps" }
    }

    private fun release() {
        if (recorder != null) finishVideo()
        runCatching { camera?.release() }
        camera = null
        snapping = false
    }

    private fun command(action: String): String {
        if (!hasWindowFocus()) return "Bring camera to front"
        val cam = camera ?: return "Check camera permission"
        if (snapping) return "Camera busy"
        if (action == "stop") return if (recorder != null) finishVideo() else "No video running"
        if (recorder != null) return "Recording - stop video first"
        return try {
            when (action) {
                "flip" -> {
                    val target = if (info(lens).facing == Camera.CameraInfo.CAMERA_FACING_FRONT)
                        Camera.CameraInfo.CAMERA_FACING_BACK else Camera.CameraInfo.CAMERA_FACING_FRONT
                    val next = findLens(target)
                    if (next == null) "No other camera" else {
                        val previous = lens
                        release()
                        lens = next
                        open()
                        if (camera == null) {
                            lens = previous
                            open()
                            "Switch failed"
                        } else if (target == Camera.CameraInfo.CAMERA_FACING_FRONT) "Front camera" else "Rear camera"
                    }
                }
                "photo" -> {
                    snapping = true
                    cam.takePicture(null, null) { bytes, source ->
                        snapping = false
                        if (camera === source) runCatching { source.startPreview() }
                        save(false) { file -> file.writeBytes(bytes) }
                    }
                    "Taking photo"
                }
                "video" -> {
                    val profile = CamcorderProfile.get(lens, CamcorderProfile.QUALITY_480P)
                    val file = File.createTempFile("record", ".mp4", cacheDir)
                    clip = file
                    val rec = MediaRecorder()
                    recorder = rec
                    cam.unlock()
                    rec.apply {
                        setCamera(cam)
                        setVideoSource(MediaRecorder.VideoSource.CAMERA)
                        setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
                        setVideoSize(profile.videoFrameWidth, profile.videoFrameHeight)
                        setVideoFrameRate(profile.videoFrameRate)
                        setVideoEncodingBitRate(profile.videoBitRate)
                        setVideoEncoder(MediaRecorder.VideoEncoder.H264)
                        setOrientationHint(this@FieldCamera.rotation)
                        setOutputFile(file.absolutePath)
                        setPreviewDisplay(this@FieldCamera.surface.holder.surface)
                        setMaxDuration(300000)
                        setOnInfoListener { r, what, _ -> if (r === recorder && what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED) finishVideo() }
                        setOnErrorListener { r, _, _ -> if (r === recorder) finishVideo() }
                        prepare()
                        start()
                    }
                    "REC • SILENT VIDEO"
                }
                else -> "Camera ready"
            }.also { label.text = it }
        } catch (_: Exception) {
            release()
            open()
            "Capture unavailable".also { label.text = it }
        }
    }

    private fun finishVideo(): String {
        val rec = recorder ?: return "No recording"
        recorder = null
        val file = clip
        clip = null
        val ok = runCatching { rec.stop() }.isSuccess
        runCatching { rec.release() }
        runCatching { camera?.lock(); camera?.startPreview() }
        if (!ok || file == null) {
            file?.delete()
            label.text = "Recording failed"
            return "Recording failed"
        }
        save(true) { file.renameTo(it) || file.copyTo(it, overwrite = true).exists(); file.delete() }
        label.text = "Saving video"
        return "Saving video"
    }

    private fun save(video: Boolean, write: (File) -> Unit) {
        Thread {
            val result = runCatching {
                val name = "PIP_${System.currentTimeMillis()}." + if (video) "mp4" else "jpg"
                if (Build.VERSION.SDK_INT < 29) {
                    write(File(requireNotNull(getExternalFilesDir(null)), name))
                    return@runCatching "Saved to app files"
                }
                val collection = if (video) MediaStore.Video.Media.EXTERNAL_CONTENT_URI else MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                val values = ContentValues().apply {
                    put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                    put(MediaStore.MediaColumns.MIME_TYPE, if (video) "video/mp4" else "image/jpeg")
                    put(MediaStore.MediaColumns.IS_PENDING, 1)
                }
                val tmp = File(cacheDir, name)
                try {
                    write(tmp)
                    val uri = requireNotNull(contentResolver.insert(collection, values))
                    try {
                        requireNotNull(contentResolver.openOutputStream(uri)).use { out -> tmp.inputStream().use { it.copyTo(out) } }
                        values.clear()
                        values.put(MediaStore.MediaColumns.IS_PENDING, 0)
                        contentResolver.update(uri, values, null, null)
                    } catch (e: Exception) { contentResolver.delete(uri, null, null); throw e }
                } finally { tmp.delete() }
                "Saved to gallery"
            }.getOrDefault("Save failed • check storage")
            main.post { if (recorder == null) label.text = result }
        }.start()
    }
}
