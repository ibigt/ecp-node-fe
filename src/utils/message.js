import { ElMessageBox } from 'element-plus'

/**
 * 消息确认弹框
 * @param {string} message 消息确认的内容
 * @param {Object} options 可配置参数对象
 * @returns {Promise} 确认结果 Promise
 */
export const confirmMessage = function (
    message,
    { title = '警告', type = 'warning', confirmButtonText = '确定', cancelButtonText = '取消' } = {}
) {
    return ElMessageBox.confirm(message, title, {
        type,
        confirmButtonText,
        cancelButtonText,
    })
}

