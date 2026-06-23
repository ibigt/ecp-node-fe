/**
 * 面包屑与左侧菜单对齐工具
 */

function normPath(p) {
  if (typeof p !== 'string' || !p.startsWith('/')) return ''
  return p.length > 1 ? p.replace(/\/+$/, '') : p
}

function menuLabel(m) {
  if (!m || typeof m !== 'object') return ''
  return String(m.customName || m.label || m.name || '').trim()
}

function menuPath(m) {
  if (!m || typeof m !== 'object') return ''
  const p = m.path
  return typeof p === 'string' ? p.trim() : ''
}

export function resolveSidebarMenuLeaf(currentPath, menus) {
  const cur = normPath(currentPath)
  if (!cur || !Array.isArray(menus)) {
    return { head: null, parentGroupLabel: null }
  }

  let best = null

  for (const m of menus) {
    const kids = m?.children
    const hasChildren = Array.isArray(kids) && kids.length > 0
    const groupLabel = hasChildren ? menuLabel(m) : null

    if (hasChildren) {
      for (const c of kids) {
        const path = normPath(menuPath(c))
        if (!path) continue
        const label = menuLabel(c)
        if (!label) continue
        if (cur === path || cur.startsWith(`${path}/`)) {
          if (!best || path.length > best.path.length) {
            best = { path, label, parentGroupLabel: groupLabel || null }
          }
        }
      }
    } else {
      const path = normPath(menuPath(m))
      if (!path) continue
      const label = menuLabel(m)
      if (!label) continue
      if (cur === path || cur.startsWith(`${path}/`)) {
        if (!best || path.length > best.path.length) {
          best = { path, label, parentGroupLabel: null }
        }
      }
    }
  }

  if (!best) {
    return { head: null, parentGroupLabel: null }
  }
  return {
    head: { label: best.label, path: best.path },
    parentGroupLabel: best.parentGroupLabel,
  }
}

export function mergeBreadcrumbWithSidebarHead(metaCrumbs, ctx) {
  const meta = Array.isArray(metaCrumbs)
    ? metaCrumbs.filter((c) => c && typeof c.label === 'string' && c.label)
    : []
  if (!ctx?.head?.label) return meta

  const skip = new Set([ctx.head.label])
  if (ctx.parentGroupLabel) skip.add(ctx.parentGroupLabel)
  const tail = [...meta]
  while (tail.length && skip.has(tail[0].label)) {
    tail.shift()
  }
  const headCrumb = { label: ctx.head.label }
  if (ctx.head.path) headCrumb.path = ctx.head.path
  return [headCrumb, ...tail]
}
