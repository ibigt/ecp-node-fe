/**
 * 动态计算表格最大高度
 * @param {number} extraOffset - 表格上方固定内容的总高度（头部、面包屑、搜索栏、分页、padding等），默认 200
 */
export function useTableHeight (extraOffset = 259) {
  // 系统适配的最小高度（和App.vue中的min-height保持一致）
  let height = 936
  // 浏览器内部的高度
  let innerHeight = window.innerHeight
  // 总高度
  let totalHeight = innerHeight > height ? innerHeight : height
  // 表格高度 = 总高度 - 其他元素所需的高度
  return totalHeight - extraOffset
}
