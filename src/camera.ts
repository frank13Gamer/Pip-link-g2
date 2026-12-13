// Keep Even in front so ring events and the live preview share one lifecycle.
export function recordingType(supported: (type: string) => boolean) {
  return ['video/mp4', 'video/webm;codecs=vp8', 'video/webm'].find(supported)
}
export function cameraPanel(report: (text: string) => void, store: (blob: Blob) => Promise<string>) {
  const panel = document.querySelector<HTMLDialogElement>('#viewfinder')!
  const video = panel.querySelector('video')!
  const status = panel.querySelector('output')!
  const link = document.querySelector<HTMLAnchorElement>('#lastCapture')!
  let stream: MediaStream | undefined
  let activeLens = 'environment'
  let recording: MediaRecorder | undefined
  let stopAt = 0,
    generation = 0
  let pending = false,
    saving = false
  function notice(text: string) {
    status.textContent = text
    report(text)
  }
  function close() {
    generation++
    if (recording?.state === 'recording') recording.stop()
    stream?.getTracks().forEach((track) => track.stop())
    stream = undefined
    video.srcObject = null
    panel.close()
  }
  // Voice navigation can switch the phone page while the dialog is up.
  const section = panel.closest('section')!
  new MutationObserver(() => {
    if (section.hidden && panel.open) close()
  }).observe(section, { attributes: true, attributeFilter: ['hidden'] })
  panel.oncancel = (event) => {
    event.preventDefault()
    close()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) close()
  })
  window.addEventListener('pagehide', close)
  async function deliver(blob: Blob) {
    if (!blob.size) return notice('EMPTY CAPTURE · TRY AGAIN')
    saving = true
    notice('SAVING ON PHONE…')
    try {
      if (blob.size > 33554432) throw Error('Too large')
      notice(await store(blob))
    } catch {
      if (link.href) URL.revokeObjectURL(link.href)
      link.href = URL.createObjectURL(blob)
      link.download =
        'PIP_' +
        Date.now() +
        '.' +
        (blob.type === 'image/jpeg' ? 'jpg' : blob.type.includes('mp4') ? 'mp4' : 'webm')
      link.hidden = false
      notice('NOT SAVED · DOWNLOAD IN UTILS')
    } finally {
      saving = false
    }
  }
  async function open(lens?: string) {
    const ticket = ++generation
    if (document.hidden || !navigator.mediaDevices?.getUserMedia) throw Error('No visible camera')
    panel.showModal()
    notice('ALLOW PHONE CAMERA')
    const candidate = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: lens ? { exact: lens } : { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    })
    if (ticket !== generation || document.hidden || !panel.open) {
      candidate.getTracks().forEach((track) => track.stop())
      return
    }
    activeLens = candidate.getVideoTracks()[0].getSettings().facingMode || lens || 'environment'
    stream = candidate
    stream.getVideoTracks()[0].onended = () => {
      if (stream === candidate) close()
    }
    video.srcObject = stream
    await video.play()
  }
  async function act(action: string) {
    if (action === 'close') return close()
    if (document.hidden) return close()
    if (pending || saving) return notice('CAMERA BUSY')
    if (action === 'stop') {
      if (recording?.state === 'recording') recording.stop()
      else notice('NO VIDEO RUNNING')
      return
    }
    if (recording) return notice('REC · STOP VIDEO FIRST')
    pending = true
    try {
      if (action === 'flip') {
        if (!stream) return notice('OPEN CAMERA FIRST')
        const current = activeLens
        const target = current === 'user' ? 'environment' : 'user'
        stream.getTracks().forEach(track => track.stop())
        stream = undefined
        video.srcObject = null
        try {
          await open(target)
        } catch {
          if (!panel.open || document.hidden) return
          await open(current)
          if (panel.open) notice('OTHER CAMERA UNAVAILABLE')
          return
        }
        if (panel.open) notice(target === 'user' ? 'FRONT CAMERA' : 'REAR CAMERA')
        return
      }
      if (!stream) await open()
      if (!stream || !panel.open || document.hidden) return
      if (action === 'open') return notice('CAMERA READY')
      if (!video.videoWidth || video.readyState < 2) return notice('WAIT FOR PREVIEW')
      if (action === 'photo') {
        const frame = document.createElement('canvas')
        frame.width = video.videoWidth
        frame.height = video.videoHeight
        frame.getContext('2d')!.drawImage(video, 0, 0)
        const jpeg = await new Promise<Blob | null>((resolve) => frame.toBlob(resolve, 'image/jpeg', 0.94))
        if (jpeg) await deliver(jpeg)
        else notice('PHOTO FAILED')
      } else if (action === 'video') {
        const mimeType =
          typeof MediaRecorder === 'undefined'
            ? undefined
            : recordingType((type) => MediaRecorder.isTypeSupported(type))
        if (!mimeType) return notice('VIDEO UNSUPPORTED · TRY NATIVE')
        const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1800000 })
        const chunks: Blob[] = []
        let size = 0,
          failed = false
        rec.ondataavailable = (e) => {
          chunks.push(e.data)
          size += e.data.size
          if (size >= 30000000 && rec.state === 'recording') rec.stop()
        }
        rec.onerror = () => {
          failed = true
          notice('RECORDING FAILED')
        }
        rec.onstop = () => {
          window.clearTimeout(stopAt)
          recording = undefined
          if (!failed) void deliver(new Blob(chunks, { type: mimeType.split(';')[0] }))
        }
        rec.start(1000)
        recording = rec
        stopAt = window.setTimeout(() => {
          if (rec.state === 'recording') rec.stop()
        }, 90000)
        notice('REC · SILENT VIDEO · 90S MAX')
      }
    } catch {
      close()
      notice('CHECK CAMERA ACCESS · TRY NATIVE')
    } finally {
      pending = false
    }
  }
  return { act, close, visible: () => panel.open }
}
