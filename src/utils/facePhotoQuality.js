import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

let detectorPromise
function detector() {
  if (!detectorPromise) {
    const base = `${import.meta.env.BASE_URL}models/face-landmarker`
    detectorPromise = FilesetResolver.forVisionTasks(`${base}/wasm`)
      .then(files => FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: `${base}/face_landmarker.task`, delegate: 'CPU' },
        runningMode: 'IMAGE', numFaces: 2, minFaceDetectionConfidence: 0.7,
        outputFacialTransformationMatrixes: true,
      })).catch(error => { detectorPromise = undefined; throw error })
  }
  return detectorPromise
}

// Quality thresholds are enrollment heuristics, not identity or liveness checks.
export async function validateFacePhoto(blob) {
  const image = await createImageBitmap(blob)
  try {
    const model = await detector()
    const result = model.detect(image)
    if (result.faceLandmarks.length !== 1) return { valid: false, reason: '请上传仅包含一人的清晰正面照' }
    const points = result.faceLandmarks[0]
    const xs = points.map(p => p.x), ys = points.map(p => p.y)
    const left = Math.min(...xs), top = Math.min(...ys)
    const width = Math.max(...xs) - left, height = Math.max(...ys) - top
    if (left < 0 || top < 0 || left + width > 1 || top + height > 1 || width * image.width < 160 || height * image.height < 160) {
      return { valid: false, reason: '人脸不完整或分辨率不足，请上传更清晰的照片' }
    }
    const matrix = result.facialTransformationMatrixes[0]?.data
    if (!matrix || Math.abs(Math.atan2(matrix[8], matrix[10])) > 20 * Math.PI / 180 ||
        Math.abs(Math.atan2(-matrix[9], Math.hypot(matrix[8], matrix[10]))) > 20 * Math.PI / 180 ||
        Math.abs(Math.atan2(matrix[1], matrix[0])) > 15 * Math.PI / 180) {
      return { valid: false, reason: '请正视镜头，避免侧脸、低头或歪头' }
    }
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 160
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(image, left * image.width, top * image.height, width * image.width, height * image.height, 0, 0, 160, 160)
    const { data } = ctx.getImageData(0, 0, 160, 160)
    const gray = new Float32Array(160 * 160)
    let brightness = 0
    for (let i = 0; i < gray.length; i++) {
      gray[i] = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114
      brightness += gray[i]
    }
    let sum = 0, squares = 0, count = 0
    for (let y = 1; y < 159; y++) for (let x = 1; x < 159; x++) {
      const i = y * 160 + x
      const value = gray[i - 1] + gray[i + 1] + gray[i - 160] + gray[i + 160] - 4 * gray[i]
      sum += value; squares += value * value; count++
    }
    const variance = squares / count - (sum / count) ** 2
    if (variance < 80 || brightness / gray.length < 45 || brightness / gray.length > 220) {
      return { valid: false, reason: '照片模糊或光线不合适，请重新拍摄' }
    }
    return { valid: true, reason: '高清正脸照' }
  } finally { image.close() }
}
