# 人脸照片本地校验

录入及修改人员时，前端对新增照片、摄像头照片、保留原图进行校验；至少一张通过且全部检测完成后允许保存。删除照片后重新计算状态。检测异常可重试，不作为通过处理。此校验用于页面录入体验，后端接口目前不强制同一规则。

实现：`src/utils/facePhotoQuality.js`。使用 MediaPipe Face Landmarker 0.10.32，模型和 WASM 从本站 public/models/face-landmarker 加载，无需运行时访问外网。

初始阈值（需用现场照片验收调优）：仅一张完整人脸；人脸区域宽高至少 160px；偏航和俯仰不超过 20°，歪头不超过 15°；人脸区域缩放至 160px 后灰度拉普拉斯方差至少 80；平均亮度 45–220。模型及规则存在误判，不能保证识别所有遮挡、翻拍或合成图片，不提供身份核验或活体检测。

资源来源：
- https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.32 （WASM 与 JS 使用 npm 包内原始文件）
- https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
- https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js

部署时完整发布 dist/models 目录，并保留二进制文件。资源总体约 26MB。MediaPipe 项目许可证：https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE 。
