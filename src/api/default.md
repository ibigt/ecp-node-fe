# OpenAPI definition


**简介**:OpenAPI definition


**HOST**:http://172.200.0.215:8091


**联系人**:


**Version**:v0


**接口路径**:/v3/api-docs


[TOC]






# 外部算法对接


## 获取摄像头实时取流地址（ZLMediaKit代理）


**接口地址**:`/api/external/cameras/{id}/stream`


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
|200|OK|CommonResultExternalStreamVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||ExternalStreamVO|ExternalStreamVO|
|&emsp;&emsp;streamId|流唯一标识（按摄像头ID确定性生成）|string||
|&emsp;&emsp;flvUrl|HTTP-FLV 播放地址|string||
|&emsp;&emsp;rtspUrl|RTSP 播放地址|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"streamId": "",
		"flvUrl": "http://127.0.0.1:8079/live/cam_xxx.live.flv",
		"rtspUrl": "rtsp://127.0.0.1:554/live/cam_xxx"
	}
}
```


## 查询摄像头详情（含账号密码与RTSP地址）


**接口地址**:`/api/external/cameras/{id}/detail`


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
|&emsp;&emsp;accessProtocol|接入协议（rtsp/onvif/gb28181/hikvision_sdk/dahua_sdk/dji_sdk）|string||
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
|&emsp;&emsp;detectedObjects|AI 实时检测框列表（占位，后续对接 NPU 推理服务）|array|DetectedObjectVO|
|&emsp;&emsp;&emsp;&emsp;label|检测目标标签，如 未戴安全帽|string||
|&emsp;&emsp;&emsp;&emsp;score|置信度（0~1）|number(double)||
|&emsp;&emsp;&emsp;&emsp;x|检测框起始 X（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;y|检测框起始 Y（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;w|检测框宽度（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;h|检测框高度（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;type|检测类型（danger/success/info）|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"id": "",
		"name": "",
		"cameraBrand": "HIKVISION",
		"accessProtocol": "rtsp",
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
		"modelIds": [],
		"detectedObjects": [
			{
				"label": "",
				"score": 0,
				"x": 0,
				"y": 0,
				"w": 0,
				"h": 0,
				"type": ""
			}
		]
	}
}
```


## 查询全部纳管摄像头列表


**接口地址**:`/api/external/cameras/list`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListCameraExternalVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|CameraExternalVO|
|&emsp;&emsp;id|视频流通道唯一ID|string||
|&emsp;&emsp;name|视频终端自定义名称|string||
|&emsp;&emsp;cameraBrand|摄像头品牌（HIKVISION/DAHUA/GENERIC）|string||
|&emsp;&emsp;ip|摄像头IP地址|string||
|&emsp;&emsp;port|RTSP端口号|integer(int32)||
|&emsp;&emsp;resolution|画面网关物理分辨率|string||
|&emsp;&emsp;status|链路网络连接状态（active/inactive）|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"id": "",
			"name": "",
			"cameraBrand": "",
			"ip": "",
			"port": 0,
			"resolution": "",
			"status": ""
		}
	]
}
```


## 外部算法告警回传


**接口地址**:`/api/external/alarms/report`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "cameraId": "",
  "alertName": "",
  "level": "warning",
  "algorithm": "",
  "time": "",
  "snapshotBase64": "",
  "boxJson": "{\"x\":10.5,\"y\":20.3,\"w\":30,\"h\":40}"
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|externalAlarmReportForm|外部算法告警回传请求|body|true|ExternalAlarmReportForm|ExternalAlarmReportForm|
|&emsp;&emsp;cameraId|摄像头ID||true|string||
|&emsp;&emsp;alertName|违规报警具体名称||true|string||
|&emsp;&emsp;level|警报严重等级（warning/critical/fatal）||false|string||
|&emsp;&emsp;algorithm|触发告警的算法标识（缺省为 外部算法）||false|string||
|&emsp;&emsp;time|告警判定时间（yyyy-MM-dd HH:mm:ss，缺省为服务端当前时间）||false|string||
|&emsp;&emsp;snapshotBase64|违规帧JPEG抓拍图片Base64（可选）||false|string||
|&emsp;&emsp;boxJson|检测框坐标JSON字符串；支持百分比单框/多框，以及 image_size + detections[].bbox_xyxy 像素坐标（可选）||false|string||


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


**请求方式**:`POST`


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
|&emsp;&emsp;cpuCores|CPU 核心数|integer(int32)||
|&emsp;&emsp;cpuUsage|CPU 使用率（%）|number(double)||
|&emsp;&emsp;gpuUsage|GPU 使用率（%）|number(double)||
|&emsp;&emsp;npuUsage|NPU 使用率（%）|number(double)||
|&emsp;&emsp;npuTopsUsed|NPU 已用算力（TOPS）|number(double)||
|&emsp;&emsp;npuTopsTotal|NPU 总算力（TOPS），默认 6.0|number(double)||
|&emsp;&emsp;ramTotal|内存总量（GB）|number(double)||
|&emsp;&emsp;ramUsage|内存已用（GB）|number(double)||
|&emsp;&emsp;ramPercent|内存使用率（%）|number(double)||
|&emsp;&emsp;deviceTemperature|设备温度（℃），取 CPU/NPU 温度较大值|number(double)||
|&emsp;&emsp;diskTotal|磁盘总量（GB）|number(double)||
|&emsp;&emsp;diskUsed|磁盘已用（GB）|number(double)||
|&emsp;&emsp;diskPercent|磁盘使用率（%）|number(double)||
|&emsp;&emsp;systemUptime|系统运行时长，如 12d 4h 32m|string||
|&emsp;&emsp;npuModel|边缘硬件芯片架构，如 Rockchip RK3588 (6 TOPS NPU)|string||
|&emsp;&emsp;firmwareVersion|核心固件版本，如 v1.4.2-build0602|string||
|&emsp;&emsp;cpuSerial|硬件 SoC CPU 序列号|string||
|&emsp;&emsp;macAddress|网卡主物理接口（eth0）MAC 地址|string||
|&emsp;&emsp;eth1Mac|网卡次物理接口（eth1）MAC 地址|string||
|&emsp;&emsp;localTime|本地时间 yyyy-MM-dd HH:mm:ss|string||
|&emsp;&emsp;cameraChannels|视频通道数|integer(int32)||
|&emsp;&emsp;pendingAlarms|待处理警报数（未核销）|integer(int64)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"cpuCores": 0,
		"cpuUsage": 0,
		"gpuUsage": 0,
		"npuUsage": 0,
		"npuTopsUsed": 0,
		"npuTopsTotal": 0,
		"ramTotal": 0,
		"ramUsage": 0,
		"ramPercent": 0,
		"deviceTemperature": 0,
		"diskTotal": 0,
		"diskUsed": 0,
		"diskPercent": 0,
		"systemUptime": "",
		"npuModel": "",
		"firmwareVersion": "",
		"cpuSerial": "",
		"macAddress": "",
		"eth1Mac": "",
		"localTime": "",
		"cameraChannels": 0,
		"pendingAlarms": 0
	}
}
```


## 获取实时资源指标


**接口地址**:`/api/dashboard/metrics/realtime`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultRealtimeMetricsVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||RealtimeMetricsVO|RealtimeMetricsVO|
|&emsp;&emsp;cpuUsage|CPU 使用率（%）|number(double)||
|&emsp;&emsp;gpuUsage|GPU 使用率（%）|number(double)||
|&emsp;&emsp;ramPercent|内存使用率（%）|number(double)||
|&emsp;&emsp;temperature|设备温度（℃）|number(double)||
|&emsp;&emsp;npuUsage|NPU 使用率（%）|number(double)||
|&emsp;&emsp;npuTopsUsed|NPU 已用算力（TOPS）|number(double)||
|&emsp;&emsp;sampleTime|采样时间 yyyy-MM-dd HH:mm:ss|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"cpuUsage": 0,
		"gpuUsage": 0,
		"ramPercent": 0,
		"temperature": 0,
		"npuUsage": 0,
		"npuTopsUsed": 0,
		"sampleTime": ""
	}
}
```


## 获取最近未核销告警列表


**接口地址**:`/api/dashboard/alerts/recent`


**请求方式**:`POST`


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
|&emsp;&emsp;confidence|最高置信度（0~1，供最低置信度筛选）|number(double)||
|&emsp;&emsp;confirmed|隐患核销状态（0:待确认, 1:已确认核销）|integer(int32)||
|&emsp;&emsp;boxJson|检测框坐标JSON（yoloBoxJson 的别名）|string||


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
			"confidence": 0,
			"confirmed": 0,
			"boxJson": ""
		}
	]
}
```


# 视频终端管理


## 新建视频终端


**接口地址**:`/api/cameras`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "name": "生产车间主出入口",
  "accessProtocol": "rtsp",
  "port": 554,
  "username": "admin",
  "password": "",
  "streamUrl": "rtsp://192.168.1.50/Streaming/Channels/101",
  "streamType": "main",
  "resolution": "1920x1080",
  "remark": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraSaveForm|新建视频终端|body|true|CameraSaveForm|CameraSaveForm|
|&emsp;&emsp;name|视频终端名称||true|string||
|&emsp;&emsp;accessProtocol|接入协议（rtsp/onvif/gb28181/hikvision_sdk/dahua_sdk/dji_sdk）||false|string||
|&emsp;&emsp;port|服务端口||true|integer(int32)||
|&emsp;&emsp;username|登录用户名||false|string||
|&emsp;&emsp;password|登录密码||false|string||
|&emsp;&emsp;streamUrl|取流地址（按接入协议填写：RTSP 流地址 / SDK 服务地址等）||true|string||
|&emsp;&emsp;streamType|取流通道（main 主码流 / sub 子码流）||false|string||
|&emsp;&emsp;resolution|画面分辨率||false|string||
|&emsp;&emsp;remark|备注说明||false|string||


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
|200|OK||


**响应参数**:


暂无


**响应示例**:
```javascript

```


## 更新视频终端防区


**接口地址**:`/api/cameras/update`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": "",
  "roiX": 0,
  "roiY": 0,
  "roiW": 0,
  "roiH": 0
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraUpdateForm|更新视频终端防区（ROI）|body|true|CameraUpdateForm|CameraUpdateForm|
|&emsp;&emsp;id|视频终端唯一ID||true|string||
|&emsp;&emsp;roiX|ROI起始X (%)||false|number(double)||
|&emsp;&emsp;roiY|ROI起始Y (%)||false|number(double)||
|&emsp;&emsp;roiW|ROI宽度 (%)||false|number(double)||
|&emsp;&emsp;roiH|ROI高度 (%)||false|number(double)||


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


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": "",
  "modelIds": []
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraAlgorithmUpdateForm|更新视频终端关联算法|body|true|CameraAlgorithmUpdateForm|CameraAlgorithmUpdateForm|
|&emsp;&emsp;id|视频终端唯一ID||true|string||
|&emsp;&emsp;modelIds|关联算法ID列表||false|array|string|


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
  "keyword": "",
  "protocol": "rtsp",
  "status": "active"
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|cameraListForm|视频终端分页查询|body|true|CameraListForm|CameraListForm|
|&emsp;&emsp;current|当前页码||false|integer(int32)||
|&emsp;&emsp;size|每页条数||false|integer(int32)||
|&emsp;&emsp;keyword|||false|string||
|&emsp;&emsp;protocol|接入协议（rtsp/onvif/gb28181/hikvision_sdk/dahua_sdk/dji_sdk），空=全部||false|string||
|&emsp;&emsp;status|链路状态（active 在线 / inactive 离线），空=全部||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultPageCameraListVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||PageCameraListVO|PageCameraListVO|
|&emsp;&emsp;records||array|CameraListVO|
|&emsp;&emsp;&emsp;&emsp;id|视频终端唯一ID|string||
|&emsp;&emsp;&emsp;&emsp;name|视频终端名称|string||
|&emsp;&emsp;&emsp;&emsp;protocol|视频流协议（RTSP）|string||
|&emsp;&emsp;&emsp;&emsp;resolution|画面分辨率|string||
|&emsp;&emsp;&emsp;&emsp;algorithmCount|关联算法个数|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;status|链路状态（active 在线 / inactive 离线）|string||
|&emsp;&emsp;total||integer(int64)||
|&emsp;&emsp;size||integer(int64)||
|&emsp;&emsp;current||integer(int64)||
|&emsp;&emsp;orders||array|OrderItem|
|&emsp;&emsp;&emsp;&emsp;column||string||
|&emsp;&emsp;&emsp;&emsp;asc||boolean||
|&emsp;&emsp;optimizeCountSql||PageCameraListVO|PageCameraListVO|
|&emsp;&emsp;searchCount||PageCameraListVO|PageCameraListVO|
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
				"protocol": "",
				"resolution": "",
				"algorithmCount": 0,
				"status": ""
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


## 查询可用算法


**接口地址**:`/api/cameras/list/algorithm`


**请求方式**:`POST`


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
|&emsp;&emsp;id|算法服务唯一ID|string||
|&emsp;&emsp;modelName|算法名称（如 安全帽与工作服检测）|string||
|&emsp;&emsp;modelArch|算法架构/类别（如 yolo、qwen3:8b）|string||
|&emsp;&emsp;apiEndpoint|算法访问路径（POST multipart image 调用）|string||
|&emsp;&emsp;modelType|算法类型（yolo/视觉/非视觉）|string||
|&emsp;&emsp;sourceType|算法来源（内置）|string||
|&emsp;&emsp;status|算法状态（运行中/停用）|string||
|&emsp;&emsp;riskLevel|风险等级（warning/critical/fatal）|string||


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
			"apiEndpoint": "",
			"modelType": "",
			"sourceType": "",
			"status": "",
			"riskLevel": ""
		}
	]
}
```


## 算法识别摄像头


**接口地址**:`/api/cameras/identify/algorithm`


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


## 获取视频终端详情


**接口地址**:`/api/cameras/detail`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultCameraDetailVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||CameraDetailVO|CameraDetailVO|
|&emsp;&emsp;id|视频终端唯一 ID|string||
|&emsp;&emsp;name|视频终端名称|string||
|&emsp;&emsp;status|当前状态（active 在线 / inactive 离线）|string||
|&emsp;&emsp;accessProtocol|接入方式（rtsp/onvif/gb28181/hikvision_sdk/dahua_sdk/dji_sdk）|string||
|&emsp;&emsp;streamProtocol|视频流协议（如 ONVIF / RTSP）|string||
|&emsp;&emsp;resolution|画面分辨率（如 1920x1080）|string||
|&emsp;&emsp;fps|帧率 FPS|integer(int32)||
|&emsp;&emsp;endpoint|地址 / 服务（摄像头 IP）|string||
|&emsp;&emsp;port|服务端口|integer(int32)||
|&emsp;&emsp;username|登录用户名|string||
|&emsp;&emsp;passwordConfigured|是否已配置密码（true 已配置 / false 未配置，明文不回显）|boolean||
|&emsp;&emsp;streamType|码流类型（main 主码流 / sub 子码流）|string||
|&emsp;&emsp;rtspUrl|流地址 / RTSP 地址（脱敏，不含用户名密码）|string||
|&emsp;&emsp;streamUrl|实时取流播放地址（MJPEG）|string||
|&emsp;&emsp;remark|备注|string||
|&emsp;&emsp;channels|视频通道列表（当前为单通道）|array|CameraChannelVO|
|&emsp;&emsp;&emsp;&emsp;channelName|通道名称（如 生产车间主出入口主码流）|string||
|&emsp;&emsp;&emsp;&emsp;channelNumber|通道编号（如 RTSP-Channel01）|string||
|&emsp;&emsp;&emsp;&emsp;channelStatus|通道状态（已登记/未登记）|string||
|&emsp;&emsp;&emsp;&emsp;streamType|码流类型（main 主码流 / sub 子码流）|string||
|&emsp;&emsp;algorithms|已加载算法列表（由 modelIds 关联算法目录展开）|array|AlgorithmVO|
|&emsp;&emsp;&emsp;&emsp;id|算法标识，如 helmet_vest|string||
|&emsp;&emsp;&emsp;&emsp;name|算法名称，如 安全帽与工作服检测|string||
|&emsp;&emsp;&emsp;&emsp;type|算法类型，如 人员安全防护|string||
|&emsp;&emsp;&emsp;&emsp;model|关联模型文件，如 YOLOv8s_Helmet_RK3588.rknn|string||
|&emsp;&emsp;&emsp;&emsp;riskLevel|风险等级（warning/critical/fatal），决定告警级别|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"id": "",
		"name": "",
		"status": "",
		"accessProtocol": "",
		"streamProtocol": "",
		"resolution": "",
		"fps": 0,
		"endpoint": "",
		"port": 0,
		"username": "",
		"passwordConfigured": true,
		"streamType": "",
		"rtspUrl": "",
		"streamUrl": "",
		"remark": "",
		"channels": [
			{
				"channelName": "",
				"channelNumber": "",
				"channelStatus": "",
				"streamType": ""
			}
		],
		"algorithms": [
			{
				"id": "",
				"name": "",
				"type": "",
				"model": "",
				"riskLevel": ""
			}
		]
	}
}
```


## 删除视频终端


**接口地址**:`/api/cameras/delete`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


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


## 视频流设备通道树（分屏展示）


**接口地址**:`/api/cameras/channel-tree`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListChannelTreeVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|ChannelTreeVO|
|&emsp;&emsp;id|视频设备唯一 ID|string||
|&emsp;&emsp;cameraId|关联视频终端 ID|string||
|&emsp;&emsp;name|设备名称|string||
|&emsp;&emsp;protocol|接入协议（ONVIF）|string||
|&emsp;&emsp;address|设备地址（ip:port）|string||
|&emsp;&emsp;status|设备状态（1 在线 / 2 离线）|integer(int32)||
|&emsp;&emsp;channels|通道列表|array|ChannelNodeVO|
|&emsp;&emsp;&emsp;&emsp;id|通道唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;cameraId|关联视频终端 ID|string||
|&emsp;&emsp;&emsp;&emsp;identifier|通道标识（如 RTSP-Channel01）|string||
|&emsp;&emsp;&emsp;&emsp;describe|通道描述（如 生产车间主出入口主码流）|string||
|&emsp;&emsp;&emsp;&emsp;streamProtocol|流协议（RTSP）|string||
|&emsp;&emsp;&emsp;&emsp;playUrl|预览/播放地址|string||
|&emsp;&emsp;&emsp;&emsp;streamUrl|实时取流地址（MJPEG/HTTP-FLV）|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"id": "",
			"cameraId": "",
			"name": "",
			"protocol": "",
			"address": "",
			"status": 0,
			"channels": [
				{
					"id": "",
					"cameraId": "",
					"identifier": "",
					"describe": "",
					"streamProtocol": "",
					"playUrl": "",
					"streamUrl": ""
				}
			]
		}
	]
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
  "confirmed": 0,
  "minConfidence": 70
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
|&emsp;&emsp;minConfidence|最低置信度（0~100，取识别目标最高置信度 >= 该值）||false|number(double)||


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
|&emsp;&emsp;&emsp;&emsp;confidence|最高置信度（0~1，供最低置信度筛选）|number(double)||
|&emsp;&emsp;&emsp;&emsp;confirmed|隐患核销状态（0:待确认, 1:已确认核销）|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;boxJson|检测框坐标JSON（yoloBoxJson 的别名）|string||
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
				"confidence": 0,
				"confirmed": 0,
				"boxJson": ""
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


## 获取告警详情


**接口地址**:`/api/alarms/detail`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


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
|&emsp;&emsp;confidence|最高置信度（0~1，供最低置信度筛选）|number(double)||
|&emsp;&emsp;confirmed|隐患核销状态（0:待确认, 1:已确认核销）|integer(int32)||
|&emsp;&emsp;boxJson|检测框坐标JSON（yoloBoxJson 的别名）|string||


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
		"confidence": 0,
		"confirmed": 0,
		"boxJson": ""
	}
}
```


## 核销告警


**接口地址**:`/api/alarms/confirm`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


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


# 网络配置


## 获取边缘网关实时网口信息


**接口地址**:`/api/network/interfaces/realtime`


**请求方式**:`POST`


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


# 系统日志


## 分页查询日志列表


**接口地址**:`/api/system/logs/list`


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
  "category": "",
  "level": "",
  "startTime": "",
  "endTime": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|systemLogListForm|系统日志分页查询|body|true|SystemLogListForm|SystemLogListForm|
|&emsp;&emsp;current|当前页码||false|integer(int32)||
|&emsp;&emsp;size|每页条数||false|integer(int32)||
|&emsp;&emsp;keyword|||false|string||
|&emsp;&emsp;category|日志分类（system/alarm/operation/login），空=全部||false|string||
|&emsp;&emsp;level|日志级别（info/success/warning/error），空=全部||false|string||
|&emsp;&emsp;startTime|起始时间 yyyy-MM-dd HH:mm:ss||false|string||
|&emsp;&emsp;endTime|终止时间 yyyy-MM-dd HH:mm:ss||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultPageSystemLogVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||PageSystemLogVO|PageSystemLogVO|
|&emsp;&emsp;records||array|SystemLogVO|
|&emsp;&emsp;&emsp;&emsp;id|日志唯一ID|string||
|&emsp;&emsp;&emsp;&emsp;category|日志分类（system/alarm/operation/login）|string||
|&emsp;&emsp;&emsp;&emsp;categoryLabel|分类展示文案（系统日志/告警日志/操作日志/登录日志）|string||
|&emsp;&emsp;&emsp;&emsp;source|日志来源（如 ai_visual / system），缺省取 category|string||
|&emsp;&emsp;&emsp;&emsp;level|日志级别（info/success/warning/error）|string||
|&emsp;&emsp;&emsp;&emsp;time|记录时间 yyyy-MM-dd HH:mm:ss|string||
|&emsp;&emsp;&emsp;&emsp;message|日志内容|string||
|&emsp;&emsp;&emsp;&emsp;operator|操作人（操作日志），匿名未登录为 匿名|string||
|&emsp;&emsp;total||integer(int64)||
|&emsp;&emsp;size||integer(int64)||
|&emsp;&emsp;current||integer(int64)||
|&emsp;&emsp;orders||array|OrderItem|
|&emsp;&emsp;&emsp;&emsp;column||string||
|&emsp;&emsp;&emsp;&emsp;asc||boolean||
|&emsp;&emsp;optimizeCountSql||PageSystemLogVO|PageSystemLogVO|
|&emsp;&emsp;searchCount||PageSystemLogVO|PageSystemLogVO|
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
				"category": "",
				"categoryLabel": "",
				"source": "",
				"level": "",
				"time": "",
				"message": "",
				"operator": ""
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


## 导出日志（CSV）


**接口地址**:`/api/system/logs/export`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "ids": [],
  "category": "",
  "level": "",
  "startTime": "",
  "endTime": "",
  "keyword": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|systemLogExportForm|系统日志导出请求|body|true|SystemLogExportForm|SystemLogExportForm|
|&emsp;&emsp;ids|选中日志ID列表；为空时按以下筛选条件导出||false|array|string|
|&emsp;&emsp;category|日志分类（system/alarm/operation/login），空=全部||false|string||
|&emsp;&emsp;level|日志级别（info/success/warning/error），空=全部||false|string||
|&emsp;&emsp;startTime|起始时间 yyyy-MM-dd HH:mm:ss||false|string||
|&emsp;&emsp;endTime|终止时间 yyyy-MM-dd HH:mm:ss||false|string||
|&emsp;&emsp;keyword|日志内容关键字（模糊匹配）||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK||


**响应参数**:


暂无


**响应示例**:
```javascript

```


# 智能助手


## 停止视频流监控


**接口地址**:`/api/ai/stop`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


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


## 开启视频流监控（通过 SSE 建立连接并实时接收告警）


**接口地址**:`/api/ai/start`


**请求方式**:`POST`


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


**请求方式**:`POST`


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
|&emsp;&emsp;id|算法服务唯一ID|string||
|&emsp;&emsp;modelName|算法名称（如 安全帽与工作服检测）|string||
|&emsp;&emsp;modelArch|算法架构/类别（如 yolo、qwen3:8b）|string||
|&emsp;&emsp;apiEndpoint|算法访问路径（POST multipart image 调用）|string||
|&emsp;&emsp;modelType|算法类型（yolo/视觉/非视觉）|string||
|&emsp;&emsp;sourceType|算法来源（内置）|string||
|&emsp;&emsp;status|算法状态（运行中/停用）|string||
|&emsp;&emsp;riskLevel|风险等级（warning/critical/fatal）|string||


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
			"apiEndpoint": "",
			"modelType": "",
			"sourceType": "",
			"status": "",
			"riskLevel": ""
		}
	]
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


## 获取可用于智能助手的摄像头列表


**接口地址**:`/api/ai/assistant/cameras`


**请求方式**:`POST`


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
|&emsp;&emsp;accessProtocol|接入协议（rtsp/onvif/gb28181/hikvision_sdk/dahua_sdk/dji_sdk）|string||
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
|&emsp;&emsp;detectedObjects|AI 实时检测框列表（占位，后续对接 NPU 推理服务）|array|DetectedObjectVO|
|&emsp;&emsp;&emsp;&emsp;label|检测目标标签，如 未戴安全帽|string||
|&emsp;&emsp;&emsp;&emsp;score|置信度（0~1）|number(double)||
|&emsp;&emsp;&emsp;&emsp;x|检测框起始 X（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;y|检测框起始 Y（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;w|检测框宽度（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;h|检测框高度（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;type|检测类型（danger/success/info）|string||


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
			"accessProtocol": "rtsp",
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
			"modelIds": [],
			"detectedObjects": [
				{
					"label": "",
					"score": 0,
					"x": 0,
					"y": 0,
					"w": 0,
					"h": 0,
					"type": ""
				}
			]
		}
	]
}
```


## 算法目录列表（解析-绑定勾选用）


**接口地址**:`/api/ai/algorithms/list`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListAlgorithmVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|AlgorithmVO|
|&emsp;&emsp;id|算法标识，如 helmet_vest|string||
|&emsp;&emsp;name|算法名称，如 安全帽与工作服检测|string||
|&emsp;&emsp;type|算法类型，如 人员安全防护|string||
|&emsp;&emsp;model|关联模型文件，如 YOLOv8s_Helmet_RK3588.rknn|string||
|&emsp;&emsp;riskLevel|风险等级（warning/critical/fatal），决定告警级别|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"id": "",
			"name": "",
			"type": "",
			"model": "",
			"riskLevel": ""
		}
	]
}
```


## 获取当前正在监控的摄像头ID列表


**接口地址**:`/api/ai/active`


**请求方式**:`POST`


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


# 算法管理-绑定方案


## 创建绑定方案


**接口地址**:`/api/ai/bindings`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "name": "",
  "enabled": true,
  "algorithmIds": [],
  "cameraIds": [],
  "timing": {
    "confirmDurationSeconds": 0,
    "repeatMode": "",
    "repeatIntervalValue": 0,
    "repeatIntervalUnit": "",
    "clearDurationSeconds": 0,
    "confidence": 0
  }
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|bindingSaveForm|创建/更新绑定方案请求体|body|true|BindingSaveForm|BindingSaveForm|
|&emsp;&emsp;name|绑定方案名称||false|string||
|&emsp;&emsp;enabled|是否启用，默认 true||false|boolean||
|&emsp;&emsp;algorithmIds|绑定的算法标识列表（至少 1 个）||false|array|string|
|&emsp;&emsp;cameraIds|绑定的视频终端 ID 列表（至少 1 个）||false|array|string|
|&emsp;&emsp;timing|告警时序配置||false|BindingTimingForm|BindingTimingForm|
|&emsp;&emsp;&emsp;&emsp;confirmDurationSeconds|连续满足时长（秒），目标持续满足达到此时长才建立告警事件||false|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;repeatMode|提醒方式（once 仅首次报警 / periodic 按周期重复提醒）||false|string||
|&emsp;&emsp;&emsp;&emsp;repeatIntervalValue|重复提醒间隔值（periodic 时有效，正整数）||false|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;repeatIntervalUnit|重复提醒间隔单位（minute 分钟 / hour 小时）||false|string||
|&emsp;&emsp;&emsp;&emsp;clearDurationSeconds|连续消失解除时长（秒），短暂不可见不立即结束事件||false|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;confidence|置信度阈值（%），取值 30~95||false|integer(int32)||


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


## 更新绑定方案


**接口地址**:`/api/ai/bindings/update`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "name": "",
  "enabled": true,
  "algorithmIds": [],
  "cameraIds": [],
  "timing": {
    "confirmDurationSeconds": 0,
    "repeatMode": "",
    "repeatIntervalValue": 0,
    "repeatIntervalUnit": "",
    "clearDurationSeconds": 0,
    "confidence": 0
  },
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|bindingUpdateForm|更新绑定方案请求体|body|true|BindingUpdateForm|BindingUpdateForm|
|&emsp;&emsp;name|绑定方案名称||false|string||
|&emsp;&emsp;enabled|是否启用，默认 true||false|boolean||
|&emsp;&emsp;algorithmIds|绑定的算法标识列表（至少 1 个）||false|array|string|
|&emsp;&emsp;cameraIds|绑定的视频终端 ID 列表（至少 1 个）||false|array|string|
|&emsp;&emsp;timing|告警时序配置||false|BindingTimingForm|BindingTimingForm|
|&emsp;&emsp;&emsp;&emsp;confirmDurationSeconds|连续满足时长（秒），目标持续满足达到此时长才建立告警事件||false|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;repeatMode|提醒方式（once 仅首次报警 / periodic 按周期重复提醒）||false|string||
|&emsp;&emsp;&emsp;&emsp;repeatIntervalValue|重复提醒间隔值（periodic 时有效，正整数）||false|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;repeatIntervalUnit|重复提醒间隔单位（minute 分钟 / hour 小时）||false|string||
|&emsp;&emsp;&emsp;&emsp;clearDurationSeconds|连续消失解除时长（秒），短暂不可见不立即结束事件||false|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;confidence|置信度阈值（%），取值 30~95||false|integer(int32)||
|&emsp;&emsp;id|绑定方案 ID（必填）||false|string||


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


## 启用-停用绑定方案


**接口地址**:`/api/ai/bindings/status`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": "",
  "enabled": true
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|bindingStatusForm|启用/停用绑定方案请求体|body|true|BindingStatusForm|BindingStatusForm|
|&emsp;&emsp;id|绑定方案 ID（必填）||false|string||
|&emsp;&emsp;enabled|目标启用状态（true 启用 / false 停用）||false|boolean||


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


## 算法管理页统计卡数据


**接口地址**:`/api/ai/bindings/overview`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultBindingOverviewVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||BindingOverviewVO|BindingOverviewVO|
|&emsp;&emsp;totalBindings|绑定方案总数|integer(int64)||
|&emsp;&emsp;enabledBindings|已启用方案数|integer(int64)||
|&emsp;&emsp;activeCombos|生效组合数（算法 × 视频终端，仅统计启用方案）|integer(int64)||
|&emsp;&emsp;coveredCameras|覆盖摄像头数（启用方案覆盖的终端去重）|integer(int64)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"totalBindings": 0,
		"enabledBindings": 0,
		"activeCombos": 0,
		"coveredCameras": 0
	}
}
```


## 绑定方案分页查询


**接口地址**:`/api/ai/bindings/list`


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
  "status": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|bindingListForm|绑定方案分页查询请求体|body|true|BindingListForm|BindingListForm|
|&emsp;&emsp;current|当前页码||false|integer(int32)||
|&emsp;&emsp;size|每页条数||false|integer(int32)||
|&emsp;&emsp;keyword|||false|string||
|&emsp;&emsp;status|启用状态筛选（enabled 运行中 / disabled 已停用 / 不传查全部）||false|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultPageAlgorithmBinding|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||PageAlgorithmBinding|PageAlgorithmBinding|
|&emsp;&emsp;records||array|AlgorithmBinding|
|&emsp;&emsp;&emsp;&emsp;id|绑定方案唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;name|绑定方案名称|string||
|&emsp;&emsp;&emsp;&emsp;enabled|是否启用（true 运行中 / false 已停用）|boolean||
|&emsp;&emsp;&emsp;&emsp;algorithmIds|绑定的算法标识列表（至少 1 个）|array|string|
|&emsp;&emsp;&emsp;&emsp;cameraIds|绑定的视频终端 ID 列表（至少 1 个）|array|string|
|&emsp;&emsp;&emsp;&emsp;timing|告警时序配置|BindingTimingForm|BindingTimingForm|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;confirmDurationSeconds|连续满足时长（秒），目标持续满足达到此时长才建立告警事件|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;repeatMode|提醒方式（once 仅首次报警 / periodic 按周期重复提醒）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;repeatIntervalValue|重复提醒间隔值（periodic 时有效，正整数）|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;repeatIntervalUnit|重复提醒间隔单位（minute 分钟 / hour 小时）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;clearDurationSeconds|连续消失解除时长（秒），短暂不可见不立即结束事件|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;confidence|置信度阈值（%），取值 30~95|integer(int32)||
|&emsp;&emsp;total||integer(int64)||
|&emsp;&emsp;size||integer(int64)||
|&emsp;&emsp;current||integer(int64)||
|&emsp;&emsp;orders||array|OrderItem|
|&emsp;&emsp;&emsp;&emsp;column||string||
|&emsp;&emsp;&emsp;&emsp;asc||boolean||
|&emsp;&emsp;optimizeCountSql||PageAlgorithmBinding|PageAlgorithmBinding|
|&emsp;&emsp;searchCount||PageAlgorithmBinding|PageAlgorithmBinding|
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
				"enabled": true,
				"algorithmIds": [],
				"cameraIds": [],
				"timing": {
					"confirmDurationSeconds": 0,
					"repeatMode": "",
					"repeatIntervalValue": 0,
					"repeatIntervalUnit": "",
					"clearDurationSeconds": 0,
					"confidence": 0
				}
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


## 删除绑定方案


**接口地址**:`/api/ai/bindings/delete`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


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


## 摄像头下拉框选项（全部视频终端 id + name）


**接口地址**:`/api/ai/bindings/camera/options`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListIdNameVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|IdNameVO|
|&emsp;&emsp;id|选项ID|string||
|&emsp;&emsp;name|选项名称|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"id": "",
			"name": ""
		}
	]
}
```


## 算法下拉框选项（全部算法 id + name）


**接口地址**:`/api/ai/bindings/algorithm/options`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


暂无


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultListIdNameVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||array|IdNameVO|
|&emsp;&emsp;id|选项ID|string||
|&emsp;&emsp;name|选项名称|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": [
		{
			"id": "",
			"name": ""
		}
	]
}
```


# 手动解析


## 解析记录分页查询


**接口地址**:`/api/ai/manual/records/list`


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
  "confirmed": 0
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|manualRecordListForm|手动解析记录分页查询参数|body|true|ManualRecordListForm|ManualRecordListForm|
|&emsp;&emsp;current|当前页码||false|integer(int32)||
|&emsp;&emsp;size|每页条数||false|integer(int32)||
|&emsp;&emsp;keyword|||false|string||
|&emsp;&emsp;confirmed|核销状态（0 待确认 / 1 已核销，不传查全部）||false|integer(int32)||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultPageAnalysisRecordVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||PageAnalysisRecordVO|PageAnalysisRecordVO|
|&emsp;&emsp;records||array|AnalysisRecordVO|
|&emsp;&emsp;&emsp;&emsp;id|解析记录唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;mediaType|媒体类型（image / video）|string||
|&emsp;&emsp;&emsp;&emsp;fileName|原始文件名|string||
|&emsp;&emsp;&emsp;&emsp;aiFile|媒体文件引用（缩略图/路径），如 manual_import|string||
|&emsp;&emsp;&emsp;&emsp;sourceId|来源 ID（摄像头 ID 或 manual-import）|string||
|&emsp;&emsp;&emsp;&emsp;cameraName|来源名称（手动解析显示「手动解析」）|string||
|&emsp;&emsp;&emsp;&emsp;algorithmIds|选中的算法标识列表|array|string|
|&emsp;&emsp;&emsp;&emsp;aiValue|检测结果（事件 + 类别置信度）|array|AiValueVO|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;aiName|事件名称（如 未戴安全帽事件）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;aiClass|检测类别列表|array|AiClassVO|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;name|类别名称（如 未戴安全帽）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;confidence|置信度（0~1，如 0.89）|number(double)||
|&emsp;&emsp;&emsp;&emsp;time|分析时间 yyyy-MM-dd HH:mm:ss|string||
|&emsp;&emsp;&emsp;&emsp;confirmed|核销状态（0 待确认 / 1 已核销）|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;processingNote|处理备注|string||
|&emsp;&emsp;&emsp;&emsp;confirmedAt|核销时间 yyyy-MM-dd HH:mm:ss（未核销为 null）|string||
|&emsp;&emsp;&emsp;&emsp;detections|识别框列表（详情返回）|array|DetectionVO|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;id|识别项唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;algorithmId|算法标识|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;algorithmName|算法名称|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;label|识别标签|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;confidence|置信度（0~1）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;severity|风险等级（warning/critical/fatal）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;x|识别框 X（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;y|识别框 Y（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;w|识别框宽（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;h|识别框高（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;startSeconds|视频中目标出现起始秒（图片为 0）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;endSeconds|视频中目标结束秒（图片为 null）|number(double)||
|&emsp;&emsp;&emsp;&emsp;alerts|生成的告警列表（详情返回）|array|AlertVO|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;id|告警唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;title|告警标题|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;level|告警级别（warning/critical/fatal）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;message|告警内容|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;detectionId|关联识别项 ID|string||
|&emsp;&emsp;total||integer(int64)||
|&emsp;&emsp;size||integer(int64)||
|&emsp;&emsp;current||integer(int64)||
|&emsp;&emsp;orders||array|OrderItem|
|&emsp;&emsp;&emsp;&emsp;column||string||
|&emsp;&emsp;&emsp;&emsp;asc||boolean||
|&emsp;&emsp;optimizeCountSql||PageAnalysisRecordVO|PageAnalysisRecordVO|
|&emsp;&emsp;searchCount||PageAnalysisRecordVO|PageAnalysisRecordVO|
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
				"mediaType": "",
				"fileName": "",
				"aiFile": "",
				"sourceId": "",
				"cameraName": "",
				"algorithmIds": [],
				"aiValue": [
					{
						"aiName": "",
						"aiClass": [
							{
								"name": "",
								"confidence": 0
							}
						]
					}
				],
				"time": "",
				"confirmed": 0,
				"processingNote": "",
				"confirmedAt": "",
				"detections": [
					{
						"id": "",
						"algorithmId": "",
						"algorithmName": "",
						"label": "",
						"confidence": 0,
						"severity": "",
						"x": 0,
						"y": 0,
						"w": 0,
						"h": 0,
						"startSeconds": 0,
						"endSeconds": 0
					}
				],
				"alerts": [
					{
						"id": "",
						"title": "",
						"level": "",
						"message": "",
						"detectionId": ""
					}
				]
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


## 解析记录详情


**接口地址**:`/api/ai/manual/records/detail`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultAnalysisRecordVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||AnalysisRecordVO|AnalysisRecordVO|
|&emsp;&emsp;id|解析记录唯一 ID|string||
|&emsp;&emsp;mediaType|媒体类型（image / video）|string||
|&emsp;&emsp;fileName|原始文件名|string||
|&emsp;&emsp;aiFile|媒体文件引用（缩略图/路径），如 manual_import|string||
|&emsp;&emsp;sourceId|来源 ID（摄像头 ID 或 manual-import）|string||
|&emsp;&emsp;cameraName|来源名称（手动解析显示「手动解析」）|string||
|&emsp;&emsp;algorithmIds|选中的算法标识列表|array|string|
|&emsp;&emsp;aiValue|检测结果（事件 + 类别置信度）|array|AiValueVO|
|&emsp;&emsp;&emsp;&emsp;aiName|事件名称（如 未戴安全帽事件）|string||
|&emsp;&emsp;&emsp;&emsp;aiClass|检测类别列表|array|AiClassVO|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;name|类别名称（如 未戴安全帽）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;confidence|置信度（0~1，如 0.89）|number(double)||
|&emsp;&emsp;time|分析时间 yyyy-MM-dd HH:mm:ss|string||
|&emsp;&emsp;confirmed|核销状态（0 待确认 / 1 已核销）|integer(int32)||
|&emsp;&emsp;processingNote|处理备注|string||
|&emsp;&emsp;confirmedAt|核销时间 yyyy-MM-dd HH:mm:ss（未核销为 null）|string||
|&emsp;&emsp;detections|识别框列表（详情返回）|array|DetectionVO|
|&emsp;&emsp;&emsp;&emsp;id|识别项唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;algorithmId|算法标识|string||
|&emsp;&emsp;&emsp;&emsp;algorithmName|算法名称|string||
|&emsp;&emsp;&emsp;&emsp;label|识别标签|string||
|&emsp;&emsp;&emsp;&emsp;confidence|置信度（0~1）|number(double)||
|&emsp;&emsp;&emsp;&emsp;severity|风险等级（warning/critical/fatal）|string||
|&emsp;&emsp;&emsp;&emsp;x|识别框 X（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;y|识别框 Y（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;w|识别框宽（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;h|识别框高（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;startSeconds|视频中目标出现起始秒（图片为 0）|number(double)||
|&emsp;&emsp;&emsp;&emsp;endSeconds|视频中目标结束秒（图片为 null）|number(double)||
|&emsp;&emsp;alerts|生成的告警列表（详情返回）|array|AlertVO|
|&emsp;&emsp;&emsp;&emsp;id|告警唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;title|告警标题|string||
|&emsp;&emsp;&emsp;&emsp;level|告警级别（warning/critical/fatal）|string||
|&emsp;&emsp;&emsp;&emsp;message|告警内容|string||
|&emsp;&emsp;&emsp;&emsp;detectionId|关联识别项 ID|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"id": "",
		"mediaType": "",
		"fileName": "",
		"aiFile": "",
		"sourceId": "",
		"cameraName": "",
		"algorithmIds": [],
		"aiValue": [
			{
				"aiName": "",
				"aiClass": [
					{
						"name": "",
						"confidence": 0
					}
				]
			}
		],
		"time": "",
		"confirmed": 0,
		"processingNote": "",
		"confirmedAt": "",
		"detections": [
			{
				"id": "",
				"algorithmId": "",
				"algorithmName": "",
				"label": "",
				"confidence": 0,
				"severity": "",
				"x": 0,
				"y": 0,
				"w": 0,
				"h": 0,
				"startSeconds": 0,
				"endSeconds": 0
			}
		],
		"alerts": [
			{
				"id": "",
				"title": "",
				"level": "",
				"message": "",
				"detectionId": ""
			}
		]
	}
}
```


## 核销解析记录


**接口地址**:`/api/ai/manual/records/confirm`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": "",
  "processingNote": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|manualRecordConfirmForm|解析记录核销请求|body|true|ManualRecordConfirmForm|ManualRecordConfirmForm|
|&emsp;&emsp;id|解析记录 ID||true|string||
|&emsp;&emsp;processingNote|处理备注||false|string||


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


## 媒体预览-播放（原文件流式返回）


**接口地址**:`/api/ai/manual/media/{mediaId}/preview`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|mediaId||path|true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK||


**响应参数**:


暂无


**响应示例**:
```javascript

```


## 上传解析媒体（图片-视频）


**接口地址**:`/api/ai/manual/media/upload`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,multipart/form-data`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|file||query|true|file||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultMediaUploadVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||MediaUploadVO|MediaUploadVO|
|&emsp;&emsp;mediaId|媒体文件唯一 ID|string||
|&emsp;&emsp;fileName|原始文件名|string||
|&emsp;&emsp;fileSize|文件大小（如 22.4 MB）|string||
|&emsp;&emsp;mediaType|媒体类型（image 图片 / video 视频）|string||
|&emsp;&emsp;previewUrl|预览/播放地址|string||
|&emsp;&emsp;durationSeconds|视频时长（秒），图片为 0|number(double)||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"mediaId": "",
		"fileName": "",
		"fileSize": "",
		"mediaType": "",
		"previewUrl": "",
		"durationSeconds": 0
	}
}
```


## 触发手动解析（异步任务）


**接口地址**:`/api/ai/manual/analysis`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "mediaId": "",
  "algorithmIds": []
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|manualAnalysisForm|手动解析任务提交参数|body|true|ManualAnalysisForm|ManualAnalysisForm|
|&emsp;&emsp;mediaId|上传返回的媒体 ID||true|string||
|&emsp;&emsp;algorithmIds|选中的算法标识列表（至少 1 个）||true|array|string|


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


## 查询解析任务进度-结果


**接口地址**:`/api/ai/manual/analysis/detail`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultAnalysisTaskVO|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||AnalysisTaskVO|AnalysisTaskVO|
|&emsp;&emsp;taskId|解析任务 ID|string||
|&emsp;&emsp;status|任务状态（analyzing 解析中 / completed 已完成 / error 失败）|string||
|&emsp;&emsp;progress|进度百分比（0~100）|integer(int32)||
|&emsp;&emsp;phase|当前阶段（读取媒体元信息/初始化算法/执行视觉推理/生成识别框/汇总告警/分析完成）|string||
|&emsp;&emsp;logs|分析日志列表|array|LogEntryVO|
|&emsp;&emsp;&emsp;&emsp;time|日志时间 HH:mm:ss|string||
|&emsp;&emsp;&emsp;&emsp;level|级别（info/success/warning/error）|string||
|&emsp;&emsp;&emsp;&emsp;message|日志内容|string||
|&emsp;&emsp;result|解析记录（completed 时有值）|AnalysisRecordVO|AnalysisRecordVO|
|&emsp;&emsp;&emsp;&emsp;id|解析记录唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;mediaType|媒体类型（image / video）|string||
|&emsp;&emsp;&emsp;&emsp;fileName|原始文件名|string||
|&emsp;&emsp;&emsp;&emsp;aiFile|媒体文件引用（缩略图/路径），如 manual_import|string||
|&emsp;&emsp;&emsp;&emsp;sourceId|来源 ID（摄像头 ID 或 manual-import）|string||
|&emsp;&emsp;&emsp;&emsp;cameraName|来源名称（手动解析显示「手动解析」）|string||
|&emsp;&emsp;&emsp;&emsp;algorithmIds|选中的算法标识列表|array|string|
|&emsp;&emsp;&emsp;&emsp;aiValue|检测结果（事件 + 类别置信度）|array|AiValueVO|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;aiName|事件名称（如 未戴安全帽事件）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;aiClass|检测类别列表|array|AiClassVO|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;name|类别名称（如 未戴安全帽）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;confidence|置信度（0~1，如 0.89）|number(double)||
|&emsp;&emsp;&emsp;&emsp;time|分析时间 yyyy-MM-dd HH:mm:ss|string||
|&emsp;&emsp;&emsp;&emsp;confirmed|核销状态（0 待确认 / 1 已核销）|integer(int32)||
|&emsp;&emsp;&emsp;&emsp;processingNote|处理备注|string||
|&emsp;&emsp;&emsp;&emsp;confirmedAt|核销时间 yyyy-MM-dd HH:mm:ss（未核销为 null）|string||
|&emsp;&emsp;&emsp;&emsp;detections|识别框列表（详情返回）|array|DetectionVO|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;id|识别项唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;algorithmId|算法标识|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;algorithmName|算法名称|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;label|识别标签|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;confidence|置信度（0~1）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;severity|风险等级（warning/critical/fatal）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;x|识别框 X（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;y|识别框 Y（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;w|识别框宽（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;h|识别框高（%）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;startSeconds|视频中目标出现起始秒（图片为 0）|number(double)||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;endSeconds|视频中目标结束秒（图片为 null）|number(double)||
|&emsp;&emsp;&emsp;&emsp;alerts|生成的告警列表（详情返回）|array|AlertVO|
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;id|告警唯一 ID|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;title|告警标题|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;level|告警级别（warning/critical/fatal）|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;message|告警内容|string||
|&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;detectionId|关联识别项 ID|string||
|&emsp;&emsp;error|失败原因（error 时有值）|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"taskId": "",
		"status": "",
		"progress": 0,
		"phase": "",
		"logs": [
			{
				"time": "",
				"level": "",
				"message": ""
			}
		],
		"result": {
			"id": "",
			"mediaType": "",
			"fileName": "",
			"aiFile": "",
			"sourceId": "",
			"cameraName": "",
			"algorithmIds": [],
			"aiValue": [
				{
					"aiName": "",
					"aiClass": [
						{
							"name": "",
							"confidence": 0
						}
					]
				}
			],
			"time": "",
			"confirmed": 0,
			"processingNote": "",
			"confirmedAt": "",
			"detections": [
				{
					"id": "",
					"algorithmId": "",
					"algorithmName": "",
					"label": "",
					"confidence": 0,
					"severity": "",
					"x": 0,
					"y": 0,
					"w": 0,
					"h": 0,
					"startSeconds": 0,
					"endSeconds": 0
				}
			],
			"alerts": [
				{
					"id": "",
					"title": "",
					"level": "",
					"message": "",
					"detectionId": ""
				}
			]
		},
		"error": ""
	}
}
```


# 用户管理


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
|&emsp;&emsp;status|账户启用状态（enabled/disabled）||false|string||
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


## 更新用户信息


**接口地址**:`/api/system/users/update`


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
|&emsp;&emsp;status|账户启用状态（enabled/disabled）||false|string||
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
|&emsp;&emsp;&emsp;&emsp;status|账户启用状态（enabled/disabled）|string||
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


## 删除用户


**接口地址**:`/api/system/users/delete`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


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


# 模型服务


## 分页查询算法服务列表


**接口地址**:`/api/models/list`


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
|&emsp;&emsp;&emsp;&emsp;id|算法服务唯一ID|string||
|&emsp;&emsp;&emsp;&emsp;modelName|算法名称（如 安全帽与工作服检测）|string||
|&emsp;&emsp;&emsp;&emsp;modelArch|算法架构/类别（如 yolo、qwen3:8b）|string||
|&emsp;&emsp;&emsp;&emsp;apiEndpoint|算法访问路径（POST multipart image 调用）|string||
|&emsp;&emsp;&emsp;&emsp;modelType|算法类型（yolo/视觉/非视觉）|string||
|&emsp;&emsp;&emsp;&emsp;sourceType|算法来源（内置）|string||
|&emsp;&emsp;&emsp;&emsp;status|算法状态（运行中/停用）|string||
|&emsp;&emsp;&emsp;&emsp;riskLevel|风险等级（warning/critical/fatal）|string||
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
				"apiEndpoint": "",
				"modelType": "",
				"sourceType": "",
				"status": "",
				"riskLevel": ""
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


## 调用内置算法进行图片推理（multipart: algorithmId + image）


**接口地址**:`/api/models/invoke`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded`


**响应数据类型**:`*/*`


**接口描述**:


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|form|内置算法调用参数|query|true|AlgorithmInvokeForm|AlgorithmInvokeForm|
|&emsp;&emsp;algorithmId|算法服务ID（ai_models 主键）||true|string||
|&emsp;&emsp;image|推理图片（jpg/png，必传）||true|string(binary)||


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


## 获取算法服务详情


**接口地址**:`/api/models/detail`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


**响应状态**:


| 状态码 | 说明 | schema |
| -------- | -------- | ----- | 
|200|OK|CommonResultAiModel|


**响应参数**:


| 参数名称 | 参数说明 | 类型 | schema |
| -------- | -------- | ----- |----- | 
|code||integer(int32)|integer(int32)|
|msg||string||
|data||AiModel|AiModel|
|&emsp;&emsp;id|算法服务唯一ID|string||
|&emsp;&emsp;modelName|算法名称（如 安全帽与工作服检测）|string||
|&emsp;&emsp;modelArch|算法架构/类别（如 yolo、qwen3:8b）|string||
|&emsp;&emsp;apiEndpoint|算法访问路径（POST multipart image 调用）|string||
|&emsp;&emsp;modelType|算法类型（yolo/视觉/非视觉）|string||
|&emsp;&emsp;sourceType|算法来源（内置）|string||
|&emsp;&emsp;status|算法状态（运行中/停用）|string||
|&emsp;&emsp;riskLevel|风险等级（warning/critical/fatal）|string||


**响应示例**:
```javascript
{
	"code": 0,
	"msg": "",
	"data": {
		"id": "",
		"modelName": "",
		"modelArch": "",
		"apiEndpoint": "",
		"modelType": "",
		"sourceType": "",
		"status": "",
		"riskLevel": ""
	}
}
```


## 删除算法记录（内置算法不支持删除）


**接口地址**:`/api/models/delete`


**请求方式**:`POST`


**请求数据类型**:`application/x-www-form-urlencoded,application/json`


**响应数据类型**:`*/*`


**接口描述**:


**请求示例**:


```javascript
{
  "id": ""
}
```


**请求参数**:


| 参数名称 | 参数说明 | 请求类型    | 是否必须 | 数据类型 | schema |
| -------- | -------- | ----- | -------- | -------- | ------ |
|idForm|单ID请求体|body|true|IdForm|IdForm|
|&emsp;&emsp;id|主键 ID||true|string||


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