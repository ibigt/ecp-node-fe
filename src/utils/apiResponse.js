/** 新云平台接口成功码：0 或 200 */
export function isApiSuccess(code) {
  return code === 0 || code === 200
}
