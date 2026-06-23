import { sidebarStaticMenus } from '@/utils/sidebarMenu'

function filterHiddenMenus(menus) {
  return menus
    .filter((menu) => !menu.hidden)
    .map((menu) => {
      if (!menu.children?.length) return menu
      return { ...menu, children: menu.children.filter((child) => !child.hidden) }
    })
    .filter((menu) => !menu.children || menu.children.length > 0)
}

/**
 * 当前使用静态侧栏菜单占位，待后端菜单接口对齐后再接入动态菜单。
 */
export function resolveDisplayMenus() {
  return filterHiddenMenus(sidebarStaticMenus)
}
