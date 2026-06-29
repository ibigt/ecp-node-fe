# OpenAPI definition


**简介**:OpenAPI definition


**HOST**:http://172.171.113.84:8090


**联系人**:


**Version**:v0


**接口路径**:/v3/api-docs


[TOC]






# AI管理


## 停止视频流监控


**接口地址**:`/api/ai/stop/{cameraId}`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraId||path|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 本地上传模型（支持部署yolo算法和纳管已有大模型）


**接口地址**:`/api/ai/models/upload`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|form|模型上传/纳管|query|true|UploadModelForm|UploadModelForm|
|&emsp;&emsp;file|rknn文件（上传部署时必传，纳管时不传）||false|string(binary)||
|&emsp;&emsp;modelName|模型名称||true|string||
|&emsp;&emsp;modelArch|算法架构类型||true|string||
|&emsp;&emsp;port|服务端口||false|integer(int32)||
|&emsp;&emsp;labels|||false|string||
|&emsp;&emsp;npuCore|||false|integer(int32)||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 分页查询AI模型列表


**接口地址**:`/api/ai/models/list`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "current": 1,
  "size": 10,
  "keyword": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|pageForm|通用分页请求参数|body|true|PageForm|PageForm|
|&emsp;&emsp;current|当前页码||false|integer(int32)||
|&emsp;&emsp;size|每页条数||false|integer(int32)||
|&emsp;&emsp;keyword|||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultPageAiModel|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||PageAiModel|PageAiModel|
|&emsp;&emsp;records||array|AiModel|
|&emsp;&emsp;&emsp;&emsp;id|模型服务唯一ID|string||
|&emsp;&emsp;&emsp;&emsp;modelName|模型文件名|string||
|&emsp;&emsp;&emsp;&emsp;modelArch|推理算法框架类别|string||
|&emsp;&emsp;&emsp;&emsp;size|文件大小规格说明|string||
|&emsp;&emsp;&emsp;&emsp;filePath|本地存储中的文件路径|string||
|&emsp;&emsp;&emsp;&emsp;visionEncoderPath|视觉编码器文件路径|string||
|&emsp;&emsp;&emsp;&emsp;apiEndpoint|API访问端点（LLAMA_CPP时有效）|string||
|&emsp;&emsp;&emsp;&emsp;modelType|模型类型：视觉 / 非视觉|string||
|&emsp;&emsp;&emsp;&emsp;port|服务端口|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;sourceType|算法来源（本地上传/中心下发）|string||
|&emsp;&emsp;&emsp;&emsp;status|加载状态（部署中/运行中/已绑定）|string||
|&emsp;&emsp;&emsp;&emsp;computeCost|推理算力开销|string||
|&emsp;&emsp;&emsp;&emsp;throughput|推理吞吐延迟|string||
|&emsp;&emsp;&emsp;&emsp;coreBinding|NPU 核心绑定|string||
|&emsp;&emsp;total||integer(int64)||
|&emsp;&emsp;size||integer(int64)||
|&emsp;&emsp;current||integer(int64)||
|&emsp;&emsp;orders||array|OrderItem|
|&emsp;&emsp;&emsp;&emsp;column||string||
|&emsp;&emsp;&emsp;&emsp;asc||boolean||
|&emsp;&emsp;optimizeCountSql||PageAiModel|PageAiModel|
|&emsp;&emsp;searchCount||PageAiModel|PageAiModel|
|&emsp;&emsp;optimizeJoinOfCountSql||boolean||
|&emsp;&emsp;maxLimit||integer(int64)||
|&emsp;&emsp;countId||string||
|&emsp;&emsp;pages||integer(int64)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"records": [
			{
				"id": "",
				"modelName": "",
				"modelArch": "",
				"size": "",
				"filePath": "",
				"visionEncoderPath": "",
				"apiEndpoint": "",
				"modelType": "",
				"port": 0,
				"sourceType": "",
				"status": "",
				"computeCost": "",
				"throughput": "",
				"coreBinding": ""
			}
		],
		"total": 0,
		"size": 0,
		"current": 0,
		"orders": [
			{
				"column": "",
				"asc": true
			}
		],
		"optimizeCountSql": {},
		"searchCount": {},
		"optimizeJoinOfCountSql": true,
		"maxLimit": 0,
		"countId": "",
		"pages": 0
	}
}
```


## 中心节点下发部署成功回调


**接口地址**:`/api/ai/models/center-deploy`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "modelName": "",
  "appType": "AI模型",
  "modelArch": "qwen3:8b",
  "modelType": "",
  "port": 0
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|centerDeployForm|中心节点部署回调|body|true|CenterDeployForm|CenterDeployForm|
|&emsp;&emsp;modelName|应用名称||false|string||
|&emsp;&emsp;appType|应用类型：AI模型 / 普通应用||false|string||
|&emsp;&emsp;modelArch|算法架构类型||false|string||
|&emsp;&emsp;modelType|模型类型：视觉 / 非视觉||false|string||
|&emsp;&emsp;port|服务端口||false|integer(int32)||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 流式视觉问答（SSE 打字机效果）


**接口地址**:`/api/ai/assistant/chat`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "cameraId": "",
  "modelId": "model-qwen-001",
  "question": "",
  "imageBase64": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|assistantChatForm|智能助手对话请求|body|true|AssistantChatForm|AssistantChatForm|
|&emsp;&emsp;cameraId|摄像头通道ID（可选）||false|string||
|&emsp;&emsp;modelId|模型ID||false|string||
|&emsp;&emsp;question|用户自然语言提问||false|string||
|&emsp;&emsp;imageBase64|图片 Base64（前端抓帧后传入，不含 data:image 前缀）||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|SseEmitter|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|timeout||integer(int64)|integer(int64)|


**响应示例**:
```javascript
{
	"timeout": 0
}
```


## 开启视频流监控（通过 SSE 建立连接并实时接收告警）


**接口地址**:`/api/ai/start`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`text/event-stream`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraId||query|true|string||
|modelId||query|true|string||
|question||query|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|SseEmitter|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|timeout||integer(int64)|integer(int64)|


**响应示例**:
```javascript
{
	"timeout": 0
}
```


## 获取可用于VQA的多模态大模型列表


**接口地址**:`/api/ai/assistant/models`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListAiModel|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|AiModel|
|&emsp;&emsp;id|模型服务唯一ID|string||
|&emsp;&emsp;modelName|模型文件名|string||
|&emsp;&emsp;modelArch|推理算法框架类别|string||
|&emsp;&emsp;size|文件大小规格说明|string||
|&emsp;&emsp;filePath|本地存储中的文件路径|string||
|&emsp;&emsp;visionEncoderPath|视觉编码器文件路径|string||
|&emsp;&emsp;apiEndpoint|API访问端点（LLAMA_CPP时有效）|string||
|&emsp;&emsp;modelType|模型类型：视觉 / 非视觉|string||
|&emsp;&emsp;port|服务端口|integer(int32)||
|&emsp;&emsp;sourceType|算法来源（本地上传/中心下发）|string||
|&emsp;&emsp;status|加载状态（部署中/运行中/已绑定）|string||
|&emsp;&emsp;computeCost|推理算力开销|string||
|&emsp;&emsp;throughput|推理吞吐延迟|string||
|&emsp;&emsp;coreBinding|NPU 核心绑定|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"id": "",
			"modelName": "",
			"modelArch": "",
			"size": "",
			"filePath": "",
			"visionEncoderPath": "",
			"apiEndpoint": "",
			"modelType": "",
			"port": 0,
			"sourceType": "",
			"status": "",
			"computeCost": "",
			"throughput": "",
			"coreBinding": ""
		}
	]
}
```


## 获取可用于智能助手的摄像头列表


**接口地址**:`/api/ai/assistant/cameras`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListCameraTerminal|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|CameraTerminal|
|&emsp;&emsp;id|视频流通道唯一ID|string||
|&emsp;&emsp;name|视频终端自定义名称|string||
|&emsp;&emsp;cameraBrand|摄像头品牌（HIKVISION/DAHUA/GENERIC）|string||
|&emsp;&emsp;ip|摄像头IP地址|string||
|&emsp;&emsp;port|RTSP端口号|integer(int32)||
|&emsp;&emsp;username|登录用户名|string||
|&emsp;&emsp;password|登录密码|string||
|&emsp;&emsp;streamType|取流通道（main:主码流, sub:子码流）|string||
|&emsp;&emsp;rtspUrl|RTSP取流URL（自动拼接，前端无需传）|string||
|&emsp;&emsp;resolution|画面网关物理分辨率|string||
|&emsp;&emsp;status|链路网络连接状态（active/inactive）|string||
|&emsp;&emsp;streamUrl|MJPEG 视频流播放地址（前端直接使用）|string||
|&emsp;&emsp;roiX|ROI起始X (%)|number(double)||
|&emsp;&emsp;roiY|ROI起始Y (%)|number(double)||
|&emsp;&emsp;roiW|ROI宽度 (%)|number(double)||
|&emsp;&emsp;roiH|ROI高度 (%)|number(double)||
|&emsp;&emsp;modelIds|算法ID|array|string|


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"id": "",
			"name": "",
			"cameraBrand": "HIKVISION",
			"ip": "172.200.0.120",
			"port": 554,
			"username": "admin",
			"password": "",
			"streamType": "main",
			"rtspUrl": "",
			"resolution": "",
			"status": "",
			"streamUrl": "",
			"roiX": 0,
			"roiY": 0,
			"roiW": 0,
			"roiH": 0,
			"modelIds": []
		}
	]
}
```


## 获取当前正在监控的摄像头ID列表


**接口地址**:`/api/ai/active`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultSetString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": []
}
```


## 删除模型记录


**接口地址**:`/api/ai/models/{modelId}`


**请求方式**:`DELETE`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|modelId||path|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 中心节点删除下发应用回调


**接口地址**:`/api/ai/models/center-undeploy`


**请求方式**:`DELETE`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "modelName": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|centerUndeployForm|中心节点删除回调|body|true|CenterUndeployForm|CenterUndeployForm|
|&emsp;&emsp;modelName|应用名称||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


# 仪表盘


## 获取仪表盘概览数据


**接口地址**:`/api/dashboard/overview`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultDashboardOverviewVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||DashboardOverviewVO|DashboardOverviewVO|
|&emsp;&emsp;cpuUsage|CPU使用率|string||
|&emsp;&emsp;npuUsage|NPU使用率|string||
|&emsp;&emsp;ramUsage|内存使用率|string||
|&emsp;&emsp;diskUsage|磁盘使用率|string||
|&emsp;&emsp;iotTotal|IoT设备总数|integer(int32)||
|&emsp;&emsp;iotOnline|IoT在线设备数|integer(int64)||
|&emsp;&emsp;cameraChannels|视频通道数|integer(int32)||
|&emsp;&emsp;pendingAlarms|待处理警报数|integer(int64)||
|&emsp;&emsp;uptime|系统运行时间|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"cpuUsage": "",
		"npuUsage": "",
		"ramUsage": "",
		"diskUsage": "",
		"iotTotal": 0,
		"iotOnline": 0,
		"cameraChannels": 0,
		"pendingAlarms": 0,
		"uptime": ""
	}
}
```


## 获取最近未核销告警列表


**接口地址**:`/api/dashboard/alerts/recent`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListAlarmRecord|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|AlarmRecord|
|&emsp;&emsp;id|告警唯一事件号|string||
|&emsp;&emsp;cameraId|抓拍摄像头通道|string||
|&emsp;&emsp;cameraName|报警防区位置名称|string||
|&emsp;&emsp;algorithm|触发告警的算法标识|string||
|&emsp;&emsp;alertName|违规报警具体名称|string||
|&emsp;&emsp;level|警报严重等级（warning/critical/fatal）|string||
|&emsp;&emsp;time|本地网关判定时间戳|string||
|&emsp;&emsp;snapshotPath|违规帧JPEG抓拍图片的绝对路径|string||
|&emsp;&emsp;snapshotData|违规帧JPEG抓拍图片二进制数据|string(byte)||
|&emsp;&emsp;yoloBoxJson|序列化的YOLO抓拍违规坐标JSON|string||
|&emsp;&emsp;confirmed|隐患核销状态（0:待确认, 1:已确认核销）|integer(int32)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"id": "",
			"cameraId": "",
			"cameraName": "",
			"algorithm": "",
			"alertName": "",
			"level": "",
			"time": "",
			"snapshotPath": "",
			"snapshotData": "",
			"yoloBoxJson": "",
			"confirmed": 0
		}
	]
}
```


# 视频终端管理


## 更新视频终端防区


**接口地址**:`/api/cameras/update`


**请求方式**:`PUT`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": "",
  "name": "",
  "cameraBrand": "HIKVISION",
  "ip": "172.200.0.120",
  "port": 554,
  "username": "admin",
  "password": "",
  "streamType": "main",
  "rtspUrl": "",
  "resolution": "",
  "status": "",
  "streamUrl": "",
  "roiX": 0,
  "roiY": 0,
  "roiW": 0,
  "roiH": 0,
  "modelIds": []
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraTerminal|视频终端|body|true|CameraTerminal|CameraTerminal|
|&emsp;&emsp;id|视频流通道唯一ID||false|string||
|&emsp;&emsp;name|视频终端自定义名称||false|string||
|&emsp;&emsp;cameraBrand|摄像头品牌（HIKVISION/DAHUA/GENERIC）||false|string||
|&emsp;&emsp;ip|摄像头IP地址||false|string||
|&emsp;&emsp;port|RTSP端口号||false|integer(int32)||
|&emsp;&emsp;username|登录用户名||false|string||
|&emsp;&emsp;password|登录密码||false|string||
|&emsp;&emsp;streamType|取流通道（main:主码流, sub:子码流）||false|string||
|&emsp;&emsp;rtspUrl|RTSP取流URL（自动拼接，前端无需传）||false|string||
|&emsp;&emsp;resolution|画面网关物理分辨率||false|string||
|&emsp;&emsp;status|链路网络连接状态（active/inactive）||false|string||
|&emsp;&emsp;streamUrl|MJPEG 视频流播放地址（前端直接使用）||false|string||
|&emsp;&emsp;roiX|ROI起始X (%)||false|number(double)||
|&emsp;&emsp;roiY|ROI起始Y (%)||false|number(double)||
|&emsp;&emsp;roiW|ROI宽度 (%)||false|number(double)||
|&emsp;&emsp;roiH|ROI高度 (%)||false|number(double)||
|&emsp;&emsp;modelIds|算法ID||false|array|string|


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 更新视频终端关联算法


**接口地址**:`/api/cameras/update/algorithm`


**请求方式**:`PUT`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": "",
  "name": "",
  "cameraBrand": "HIKVISION",
  "ip": "172.200.0.120",
  "port": 554,
  "username": "admin",
  "password": "",
  "streamType": "main",
  "rtspUrl": "",
  "resolution": "",
  "status": "",
  "streamUrl": "",
  "roiX": 0,
  "roiY": 0,
  "roiW": 0,
  "roiH": 0,
  "modelIds": []
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraTerminal|视频终端|body|true|CameraTerminal|CameraTerminal|
|&emsp;&emsp;id|视频流通道唯一ID||false|string||
|&emsp;&emsp;name|视频终端自定义名称||false|string||
|&emsp;&emsp;cameraBrand|摄像头品牌（HIKVISION/DAHUA/GENERIC）||false|string||
|&emsp;&emsp;ip|摄像头IP地址||false|string||
|&emsp;&emsp;port|RTSP端口号||false|integer(int32)||
|&emsp;&emsp;username|登录用户名||false|string||
|&emsp;&emsp;password|登录密码||false|string||
|&emsp;&emsp;streamType|取流通道（main:主码流, sub:子码流）||false|string||
|&emsp;&emsp;rtspUrl|RTSP取流URL（自动拼接，前端无需传）||false|string||
|&emsp;&emsp;resolution|画面网关物理分辨率||false|string||
|&emsp;&emsp;status|链路网络连接状态（active/inactive）||false|string||
|&emsp;&emsp;streamUrl|MJPEG 视频流播放地址（前端直接使用）||false|string||
|&emsp;&emsp;roiX|ROI起始X (%)||false|number(double)||
|&emsp;&emsp;roiY|ROI起始Y (%)||false|number(double)||
|&emsp;&emsp;roiW|ROI宽度 (%)||false|number(double)||
|&emsp;&emsp;roiH|ROI高度 (%)||false|number(double)||
|&emsp;&emsp;modelIds|算法ID||false|array|string|


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 新建视频终端


**接口地址**:`/api/cameras`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": "",
  "name": "",
  "cameraBrand": "HIKVISION",
  "ip": "172.200.0.120",
  "port": 554,
  "username": "admin",
  "password": "",
  "streamType": "main",
  "rtspUrl": "",
  "resolution": "",
  "status": "",
  "streamUrl": "",
  "roiX": 0,
  "roiY": 0,
  "roiW": 0,
  "roiH": 0,
  "modelIds": []
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraTerminal|视频终端|body|true|CameraTerminal|CameraTerminal|
|&emsp;&emsp;id|视频流通道唯一ID||false|string||
|&emsp;&emsp;name|视频终端自定义名称||false|string||
|&emsp;&emsp;cameraBrand|摄像头品牌（HIKVISION/DAHUA/GENERIC）||false|string||
|&emsp;&emsp;ip|摄像头IP地址||false|string||
|&emsp;&emsp;port|RTSP端口号||false|integer(int32)||
|&emsp;&emsp;username|登录用户名||false|string||
|&emsp;&emsp;password|登录密码||false|string||
|&emsp;&emsp;streamType|取流通道（main:主码流, sub:子码流）||false|string||
|&emsp;&emsp;rtspUrl|RTSP取流URL（自动拼接，前端无需传）||false|string||
|&emsp;&emsp;resolution|画面网关物理分辨率||false|string||
|&emsp;&emsp;status|链路网络连接状态（active/inactive）||false|string||
|&emsp;&emsp;streamUrl|MJPEG 视频流播放地址（前端直接使用）||false|string||
|&emsp;&emsp;roiX|ROI起始X (%)||false|number(double)||
|&emsp;&emsp;roiY|ROI起始Y (%)||false|number(double)||
|&emsp;&emsp;roiW|ROI宽度 (%)||false|number(double)||
|&emsp;&emsp;roiH|ROI高度 (%)||false|number(double)||
|&emsp;&emsp;modelIds|算法ID||false|array|string|


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 测试摄像头连通性


**接口地址**:`/api/cameras/test-connection`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "cameraBrand": "HIKVISION",
  "ip": "172.200.0.120",
  "port": 554,
  "username": "admin",
  "password": "",
  "streamType": "main"
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraTestForm|摄像头连通性测试|body|true|CameraTestForm|CameraTestForm|
|&emsp;&emsp;cameraBrand|摄像头品牌（HIKVISION/DAHUA/GENERIC）||false|string||
|&emsp;&emsp;ip|摄像头IP地址||false|string||
|&emsp;&emsp;port|RTSP端口号||false|integer(int32)||
|&emsp;&emsp;username|登录用户名||false|string||
|&emsp;&emsp;password|登录密码||false|string||
|&emsp;&emsp;streamType|取流通道（main:主码流, sub:子码流）||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 分页查询视频终端列表


**接口地址**:`/api/cameras/list`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "current": 1,
  "size": 10,
  "keyword": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|pageForm|通用分页请求参数|body|true|PageForm|PageForm|
|&emsp;&emsp;current|当前页码||false|integer(int32)||
|&emsp;&emsp;size|每页条数||false|integer(int32)||
|&emsp;&emsp;keyword|||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultPageCameraTerminal|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||PageCameraTerminal|PageCameraTerminal|
|&emsp;&emsp;records||array|CameraTerminal|
|&emsp;&emsp;&emsp;&emsp;id|视频流通道唯一ID|string||
|&emsp;&emsp;&emsp;&emsp;name|视频终端自定义名称|string||
|&emsp;&emsp;&emsp;&emsp;cameraBrand|摄像头品牌（HIKVISION/DAHUA/GENERIC）|string||
|&emsp;&emsp;&emsp;&emsp;ip|摄像头IP地址|string||
|&emsp;&emsp;&emsp;&emsp;port|RTSP端口号|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;username|登录用户名|string||
|&emsp;&emsp;&emsp;&emsp;password|登录密码|string||
|&emsp;&emsp;&emsp;&emsp;streamType|取流通道（main:主码流, sub:子码流）|string||
|&emsp;&emsp;&emsp;&emsp;rtspUrl|RTSP取流URL（自动拼接，前端无需传）|string||
|&emsp;&emsp;&emsp;&emsp;resolution|画面网关物理分辨率|string||
|&emsp;&emsp;&emsp;&emsp;status|链路网络连接状态（active/inactive）|string||
|&emsp;&emsp;&emsp;&emsp;streamUrl|MJPEG 视频流播放地址（前端直接使用）|string||
|&emsp;&emsp;&emsp;&emsp;roiX|ROI起始X (%)|number(double)||
|&emsp;&emsp;&emsp;&emsp;roiY|ROI起始Y (%)|number(double)||
|&emsp;&emsp;&emsp;&emsp;roiW|ROI宽度 (%)|number(double)||
|&emsp;&emsp;&emsp;&emsp;roiH|ROI高度 (%)|number(double)||
|&emsp;&emsp;&emsp;&emsp;modelIds|算法ID|array|string|
|&emsp;&emsp;total||integer(int64)||
|&emsp;&emsp;size||integer(int64)||
|&emsp;&emsp;current||integer(int64)||
|&emsp;&emsp;orders||array|OrderItem|
|&emsp;&emsp;&emsp;&emsp;column||string||
|&emsp;&emsp;&emsp;&emsp;asc||boolean||
|&emsp;&emsp;optimizeCountSql||PageCameraTerminal|PageCameraTerminal|
|&emsp;&emsp;searchCount||PageCameraTerminal|PageCameraTerminal|
|&emsp;&emsp;optimizeJoinOfCountSql||boolean||
|&emsp;&emsp;maxLimit||integer(int64)||
|&emsp;&emsp;countId||string||
|&emsp;&emsp;pages||integer(int64)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"records": [
			{
				"id": "",
				"name": "",
				"cameraBrand": "HIKVISION",
				"ip": "172.200.0.120",
				"port": 554,
				"username": "admin",
				"password": "",
				"streamType": "main",
				"rtspUrl": "",
				"resolution": "",
				"status": "",
				"streamUrl": "",
				"roiX": 0,
				"roiY": 0,
				"roiW": 0,
				"roiH": 0,
				"modelIds": []
			}
		],
		"total": 0,
		"size": 0,
		"current": 0,
		"orders": [
			{
				"column": "",
				"asc": true
			}
		],
		"optimizeCountSql": {},
		"searchCount": {},
		"optimizeJoinOfCountSql": true,
		"maxLimit": 0,
		"countId": "",
		"pages": 0
	}
}
```


## 获取视频终端详情


**接口地址**:`/api/cameras/{id}`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|id||path|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultCameraTerminal|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||CameraTerminal|CameraTerminal|
|&emsp;&emsp;id|视频流通道唯一ID|string||
|&emsp;&emsp;name|视频终端自定义名称|string||
|&emsp;&emsp;cameraBrand|摄像头品牌（HIKVISION/DAHUA/GENERIC）|string||
|&emsp;&emsp;ip|摄像头IP地址|string||
|&emsp;&emsp;port|RTSP端口号|integer(int32)||
|&emsp;&emsp;username|登录用户名|string||
|&emsp;&emsp;password|登录密码|string||
|&emsp;&emsp;streamType|取流通道（main:主码流, sub:子码流）|string||
|&emsp;&emsp;rtspUrl|RTSP取流URL（自动拼接，前端无需传）|string||
|&emsp;&emsp;resolution|画面网关物理分辨率|string||
|&emsp;&emsp;status|链路网络连接状态（active/inactive）|string||
|&emsp;&emsp;streamUrl|MJPEG 视频流播放地址（前端直接使用）|string||
|&emsp;&emsp;roiX|ROI起始X (%)|number(double)||
|&emsp;&emsp;roiY|ROI起始Y (%)|number(double)||
|&emsp;&emsp;roiW|ROI宽度 (%)|number(double)||
|&emsp;&emsp;roiH|ROI高度 (%)|number(double)||
|&emsp;&emsp;modelIds|算法ID|array|string|


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"id": "",
		"name": "",
		"cameraBrand": "HIKVISION",
		"ip": "172.200.0.120",
		"port": 554,
		"username": "admin",
		"password": "",
		"streamType": "main",
		"rtspUrl": "",
		"resolution": "",
		"status": "",
		"streamUrl": "",
		"roiX": 0,
		"roiY": 0,
		"roiW": 0,
		"roiH": 0,
		"modelIds": []
	}
}
```


## 删除视频终端


**接口地址**:`/api/cameras/{id}`


**请求方式**:`DELETE`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|id||path|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## MJPEG视频流（<img> 标签直接播放）


**接口地址**:`/api/cameras/{id}/stream`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|id||path|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK||


**响应参数**:


暂无


**响应示例**:
```javascript

```


## 查询可用算法


**接口地址**:`/api/cameras/list/algorithm`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListAiModel|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|AiModel|
|&emsp;&emsp;id|模型服务唯一ID|string||
|&emsp;&emsp;modelName|模型文件名|string||
|&emsp;&emsp;modelArch|推理算法框架类别|string||
|&emsp;&emsp;size|文件大小规格说明|string||
|&emsp;&emsp;filePath|本地存储中的文件路径|string||
|&emsp;&emsp;visionEncoderPath|视觉编码器文件路径|string||
|&emsp;&emsp;apiEndpoint|API访问端点（LLAMA_CPP时有效）|string||
|&emsp;&emsp;modelType|模型类型：视觉 / 非视觉|string||
|&emsp;&emsp;port|服务端口|integer(int32)||
|&emsp;&emsp;sourceType|算法来源（本地上传/中心下发）|string||
|&emsp;&emsp;status|加载状态（部署中/运行中/已绑定）|string||
|&emsp;&emsp;computeCost|推理算力开销|string||
|&emsp;&emsp;throughput|推理吞吐延迟|string||
|&emsp;&emsp;coreBinding|NPU 核心绑定|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"id": "",
			"modelName": "",
			"modelArch": "",
			"size": "",
			"filePath": "",
			"visionEncoderPath": "",
			"apiEndpoint": "",
			"modelType": "",
			"port": 0,
			"sourceType": "",
			"status": "",
			"computeCost": "",
			"throughput": "",
			"coreBinding": ""
		}
	]
}
```


## 算法识别摄像头


**接口地址**:`/api/cameras/identify/algorithm`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "cameraId": "",
  "modelId": "model-qwen-001",
  "question": "",
  "imageBase64": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|assistantChatForm|智能助手对话请求|body|true|AssistantChatForm|AssistantChatForm|
|&emsp;&emsp;cameraId|摄像头通道ID（可选）||false|string||
|&emsp;&emsp;modelId|模型ID||false|string||
|&emsp;&emsp;question|用户自然语言提问||false|string||
|&emsp;&emsp;imageBase64|图片 Base64（前端抓帧后传入，不含 data:image 前缀）||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": []
}
```


# 数据管理


## 实时查询摄像机录像列表（ISAPI）


**接口地址**:`/api/data/management/videos/search-camera`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "cameraId": "cam-001",
  "startTime": "2026-06-18T00:00:00Z",
  "endTime": "2026-06-18T23:59:59Z",
  "maxResults": 100
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraRecordingSearchForm|摄像机录像实时查询|body|true|CameraRecordingSearchForm|CameraRecordingSearchForm|
|&emsp;&emsp;cameraId|摄像头ID||false|string||
|&emsp;&emsp;startTime|开始时间 ISO 8601||false|string||
|&emsp;&emsp;endTime|结束时间 ISO 8601||false|string||
|&emsp;&emsp;maxResults|最大返回条数||false|integer(int32)||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListCameraRecordingVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|CameraRecordingVO|
|&emsp;&emsp;cameraId||string||
|&emsp;&emsp;cameraName|摄像头名称|string||
|&emsp;&emsp;playbackUri|回放/下载 RTSP 地址|string||
|&emsp;&emsp;startTime|录像开始时间|string||
|&emsp;&emsp;endTime|录像结束时间|string||
|&emsp;&emsp;fileSize|文件大小（字节）|integer(int64)||
|&emsp;&emsp;timeLen|录像时长（秒）|number(double)||
|&emsp;&emsp;synced|是否已同步到本地归档库|boolean||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"cameraId": "",
			"cameraName": "",
			"playbackUri": "",
			"startTime": "",
			"endTime": "",
			"fileSize": 0,
			"timeLen": 0,
			"synced": true
		}
	]
}
```


## 恢复网络（上报缓存数据并清空）


**接口地址**:`/api/data/management/offline/cache/reconnect`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 切断网络（开启本地缓存）


**接口地址**:`/api/data/management/offline/cache/disconnect`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 查询离线缓存状态


**接口地址**:`/api/data/management/offline/cache/status`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultOfflineCacheStatusVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||OfflineCacheStatusVO|OfflineCacheStatusVO|
|&emsp;&emsp;offlineMode|是否处于离线缓存模式|boolean||
|&emsp;&emsp;cachedCount|缓存数据条目数|integer(int64)||
|&emsp;&emsp;cacheSizeMB|缓存占用空间（MB）|string||
|&emsp;&emsp;maxCacheMB|最大缓存额度（MB）|integer(int32)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"offlineMode": true,
		"cachedCount": 0,
		"cacheSizeMB": "",
		"maxCacheMB": 0
	}
}
```


## 查询主干链路状态


**接口地址**:`/api/data/management/offline/cache/link`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultLinkStatusVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||LinkStatusVO|LinkStatusVO|
|&emsp;&emsp;connected|边缘节点与中心节点是否连通|boolean||
|&emsp;&emsp;centerHost|中心节点IP|string||
|&emsp;&emsp;latencyMs|延迟（ms）|integer(int64)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"connected": true,
		"centerHost": "",
		"latencyMs": 0
	}
}
```


## getPlayUrl


**接口地址**:`/api/data/management/getPlayUrl`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraId||query|true|string||
|relativePath||query|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


# 告警管理


## 核销告警


**接口地址**:`/api/alarms/{id}/confirm`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|id||path|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 分页查询告警列表


**接口地址**:`/api/alarms/list`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "current": 1,
  "size": 10,
  "keyword": "",
  "cameraId": "",
  "startTime": "",
  "endTime": "",
  "confirmed": 0
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|alarmListForm|告警列表查询|body|true|AlarmListForm|AlarmListForm|
|&emsp;&emsp;current|当前页码||false|integer(int32)||
|&emsp;&emsp;size|每页条数||false|integer(int32)||
|&emsp;&emsp;keyword|||false|string||
|&emsp;&emsp;cameraId|摄像头ID||false|string||
|&emsp;&emsp;startTime|开始时间||false|string||
|&emsp;&emsp;endTime|结束时间||false|string||
|&emsp;&emsp;confirmed|核销状态（0:待确认, 1:已确认）||false|integer(int32)||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultPageAlarmRecord|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||PageAlarmRecord|PageAlarmRecord|
|&emsp;&emsp;records||array|AlarmRecord|
|&emsp;&emsp;&emsp;&emsp;id|告警唯一事件号|string||
|&emsp;&emsp;&emsp;&emsp;cameraId|抓拍摄像头通道|string||
|&emsp;&emsp;&emsp;&emsp;cameraName|报警防区位置名称|string||
|&emsp;&emsp;&emsp;&emsp;algorithm|触发告警的算法标识|string||
|&emsp;&emsp;&emsp;&emsp;alertName|违规报警具体名称|string||
|&emsp;&emsp;&emsp;&emsp;level|警报严重等级（warning/critical/fatal）|string||
|&emsp;&emsp;&emsp;&emsp;time|本地网关判定时间戳|string||
|&emsp;&emsp;&emsp;&emsp;snapshotPath|违规帧JPEG抓拍图片的绝对路径|string||
|&emsp;&emsp;&emsp;&emsp;snapshotData|违规帧JPEG抓拍图片二进制数据|string(byte)||
|&emsp;&emsp;&emsp;&emsp;yoloBoxJson|序列化的YOLO抓拍违规坐标JSON|string||
|&emsp;&emsp;&emsp;&emsp;confirmed|隐患核销状态（0:待确认, 1:已确认核销）|integer(int32)||
|&emsp;&emsp;total||integer(int64)||
|&emsp;&emsp;size||integer(int64)||
|&emsp;&emsp;current||integer(int64)||
|&emsp;&emsp;orders||array|OrderItem|
|&emsp;&emsp;&emsp;&emsp;column||string||
|&emsp;&emsp;&emsp;&emsp;asc||boolean||
|&emsp;&emsp;optimizeCountSql||PageAlarmRecord|PageAlarmRecord|
|&emsp;&emsp;searchCount||PageAlarmRecord|PageAlarmRecord|
|&emsp;&emsp;optimizeJoinOfCountSql||boolean||
|&emsp;&emsp;maxLimit||integer(int64)||
|&emsp;&emsp;countId||string||
|&emsp;&emsp;pages||integer(int64)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"records": [
			{
				"id": "",
				"cameraId": "",
				"cameraName": "",
				"algorithm": "",
				"alertName": "",
				"level": "",
				"time": "",
				"snapshotPath": "",
				"snapshotData": "",
				"yoloBoxJson": "",
				"confirmed": 0
			}
		],
		"total": 0,
		"size": 0,
		"current": 0,
		"orders": [
			{
				"column": "",
				"asc": true
			}
		],
		"optimizeCountSql": {},
		"searchCount": {},
		"optimizeJoinOfCountSql": true,
		"maxLimit": 0,
		"countId": "",
		"pages": 0
	}
}
```


## 批量核销告警


**接口地址**:`/api/alarms/batch-confirm`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
[]
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|strings|string|body|true|array||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 获取告警详情


**接口地址**:`/api/alarms/{id}`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|id||path|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultAlarmRecord|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||AlarmRecord|AlarmRecord|
|&emsp;&emsp;id|告警唯一事件号|string||
|&emsp;&emsp;cameraId|抓拍摄像头通道|string||
|&emsp;&emsp;cameraName|报警防区位置名称|string||
|&emsp;&emsp;algorithm|触发告警的算法标识|string||
|&emsp;&emsp;alertName|违规报警具体名称|string||
|&emsp;&emsp;level|警报严重等级（warning/critical/fatal）|string||
|&emsp;&emsp;time|本地网关判定时间戳|string||
|&emsp;&emsp;snapshotPath|违规帧JPEG抓拍图片的绝对路径|string||
|&emsp;&emsp;snapshotData|违规帧JPEG抓拍图片二进制数据|string(byte)||
|&emsp;&emsp;yoloBoxJson|序列化的YOLO抓拍违规坐标JSON|string||
|&emsp;&emsp;confirmed|隐患核销状态（0:待确认, 1:已确认核销）|integer(int32)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"id": "",
		"cameraId": "",
		"cameraName": "",
		"algorithm": "",
		"alertName": "",
		"level": "",
		"time": "",
		"snapshotPath": "",
		"snapshotData": "",
		"yoloBoxJson": "",
		"confirmed": 0
	}
}
```


# 网络配置


## 获取边缘网关实时网口信息


**接口地址**:`/api/network/interfaces/realtime`


**请求方式**:`GET`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListNetworkInterfaceRealtimeVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|NetworkInterfaceRealtimeVO|
|&emsp;&emsp;name|网口名称|string||
|&emsp;&emsp;displayName|网口显示名称|string||
|&emsp;&emsp;mac|MAC 地址|string||
|&emsp;&emsp;status|链路状态（up/down）|string||
|&emsp;&emsp;mtu|MTU|integer(int32)||
|&emsp;&emsp;ipv4Addresses|IPv4 地址列表|array|string|
|&emsp;&emsp;ipv6Addresses|IPv6 地址列表|array|string|
|&emsp;&emsp;gateway|默认网关|string||
|&emsp;&emsp;loopback|是否为回环接口|boolean||
|&emsp;&emsp;wireless|是否为无线网卡|boolean||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"name": "eth0",
			"displayName": "以太网卡 eth0",
			"mac": "AA:BB:CC:DD:EE:01",
			"status": "",
			"mtu": 1500,
			"ipv4Addresses": [],
			"ipv6Addresses": [],
			"gateway": "",
			"loopback": true,
			"wireless": true
		}
	]
}
```


# 用户管理


## 更新用户信息


**接口地址**:`/api/system/users/{id}`


**请求方式**:`PUT`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": "",
  "username": "",
  "passwordHash": "",
  "role": "",
  "email": "",
  "status": "",
  "regDate": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|id||path|true|string||
|userAccount|用户账户|body|true|UserAccount|UserAccount|
|&emsp;&emsp;id|账户唯一ID||false|string||
|&emsp;&emsp;username|登录用户名||false|string||
|&emsp;&emsp;passwordHash|SHA-256复合加盐密码Hash||false|string||
|&emsp;&emsp;role|角色权限（Admin/Operator/Guest）||false|string||
|&emsp;&emsp;email|用户联系人电子邮箱||false|string||
|&emsp;&emsp;status|账户启用状态（active/disabled）||false|string||
|&emsp;&emsp;regDate|注册日期（YYYY-MM-DD）||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 删除用户


**接口地址**:`/api/system/users/{id}`


**请求方式**:`DELETE`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|id||path|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 创建子账户


**接口地址**:`/api/system/users`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": "",
  "username": "",
  "passwordHash": "",
  "role": "",
  "email": "",
  "status": "",
  "regDate": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|userAccount|用户账户|body|true|UserAccount|UserAccount|
|&emsp;&emsp;id|账户唯一ID||false|string||
|&emsp;&emsp;username|登录用户名||false|string||
|&emsp;&emsp;passwordHash|SHA-256复合加盐密码Hash||false|string||
|&emsp;&emsp;role|角色权限（Admin/Operator/Guest）||false|string||
|&emsp;&emsp;email|用户联系人电子邮箱||false|string||
|&emsp;&emsp;status|账户启用状态（active/disabled）||false|string||
|&emsp;&emsp;regDate|注册日期（YYYY-MM-DD）||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 分页查询用户列表


**接口地址**:`/api/system/users/list`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "current": 1,
  "size": 10,
  "keyword": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|pageForm|通用分页请求参数|body|true|PageForm|PageForm|
|&emsp;&emsp;current|当前页码||false|integer(int32)||
|&emsp;&emsp;size|每页条数||false|integer(int32)||
|&emsp;&emsp;keyword|||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultPageUserAccount|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||PageUserAccount|PageUserAccount|
|&emsp;&emsp;records||array|UserAccount|
|&emsp;&emsp;&emsp;&emsp;id|账户唯一ID|string||
|&emsp;&emsp;&emsp;&emsp;username|登录用户名|string||
|&emsp;&emsp;&emsp;&emsp;passwordHash|SHA-256复合加盐密码Hash|string||
|&emsp;&emsp;&emsp;&emsp;role|角色权限（Admin/Operator/Guest）|string||
|&emsp;&emsp;&emsp;&emsp;email|用户联系人电子邮箱|string||
|&emsp;&emsp;&emsp;&emsp;status|账户启用状态（active/disabled）|string||
|&emsp;&emsp;&emsp;&emsp;regDate|注册日期（YYYY-MM-DD）|string||
|&emsp;&emsp;total||integer(int64)||
|&emsp;&emsp;size||integer(int64)||
|&emsp;&emsp;current||integer(int64)||
|&emsp;&emsp;orders||array|OrderItem|
|&emsp;&emsp;&emsp;&emsp;column||string||
|&emsp;&emsp;&emsp;&emsp;asc||boolean||
|&emsp;&emsp;optimizeCountSql||PageUserAccount|PageUserAccount|
|&emsp;&emsp;searchCount||PageUserAccount|PageUserAccount|
|&emsp;&emsp;optimizeJoinOfCountSql||boolean||
|&emsp;&emsp;maxLimit||integer(int64)||
|&emsp;&emsp;countId||string||
|&emsp;&emsp;pages||integer(int64)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"records": [
			{
				"id": "",
				"username": "",
				"passwordHash": "",
				"role": "",
				"email": "",
				"status": "",
				"regDate": ""
			}
		],
		"total": 0,
		"size": 0,
		"current": 0,
		"orders": [
			{
				"column": "",
				"asc": true
			}
		],
		"optimizeCountSql": {},
		"searchCount": {},
		"optimizeJoinOfCountSql": true,
		"maxLimit": 0,
		"countId": "",
		"pages": 0
	}
}
```


## 用户登出


**接口地址**:`/api/system/logout`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|Authorization||header|false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultString|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": ""
}
```


## 用户登录


**接口地址**:`/api/system/login`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "username": "admin",
  "password": 123456
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|loginForm|用户登录|body|true|LoginForm|LoginForm|
|&emsp;&emsp;username|登录用户名||false|string||
|&emsp;&emsp;password|登录密码||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultLoginVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||LoginVO|LoginVO|
|&emsp;&emsp;token|会话令牌，后续请求需携带于 Authorization 头|string||
|&emsp;&emsp;id|账户唯一ID|string||
|&emsp;&emsp;username|登录用户名|string||
|&emsp;&emsp;role|角色权限|string||
|&emsp;&emsp;email|用户联系人电子邮箱|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"token": "",
		"id": "",
		"username": "",
		"role": "",
		"email": ""
	}
}
```