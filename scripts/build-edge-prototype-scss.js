const fs = require('fs')
const path = require('path')

const indexCss = fs.readFileSync(
  path.join(__dirname, '../edge_node/src/index.css'),
  'utf8',
)
const lines = indexCss.split('\n')
const vars = lines.slice(5, 51).join('\n')
const components = lines.slice(279).join('\n')

const extras = `
  .ov-kpi4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  .ov-res-card { background: var(--bg-card); border: 1px solid var(--border-light); border-radius: 10px; padding: 12px 14px; display: flex; align-items: center; gap: 12px; position: relative; box-shadow: var(--shadow-sm); transition: all 0.2s ease; overflow: hidden; }
  .ov-res-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; border-radius: 10px 10px 0 0; background: var(--ac, var(--color-primary)); opacity: 0.75; }
  .ov-res-card:hover { transform: translateY(-2px); box-shadow: 0 4px 14px rgba(0, 0, 0, 0.07); border-color: var(--ac, var(--color-primary)); }
  .ov-gauge-wrap { position: relative; width: 56px; height: 56px; flex-shrink: 0; }
  .ov-gauge-lbl { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; font-family: var(--font-mono); color: var(--text-primary); }
  .ov-kpi-info { display: flex; flex-direction: column; gap: 2px; }
  .ov-kpi-title { font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.4px; }
  .ov-kpi-val { font-size: 15px; font-weight: 800; font-family: var(--font-mono); line-height: 1.15; }
  .ov-kpi-sub { font-size: 9px; color: var(--text-muted); }
  .ov-kpi-sub em { font-style: normal; font-weight: 600; color: var(--ac, var(--color-primary)); }
  .ov-stat-card { background: var(--bg-card); border: 1px solid var(--border-light); border-radius: 10px; padding: 11px 14px; display: flex; align-items: center; gap: 12px; box-shadow: var(--shadow-sm); transition: all 0.2s ease; position: relative; }
  .ov-stat-card:hover { transform: translateY(-2px); box-shadow: 0 4px 14px rgba(0, 0, 0, 0.07); }
  .ov-stat-icon { width: 38px; height: 38px; border-radius: 9px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .ov-stat-info { display: flex; flex-direction: column; gap: 1px; }
  .ov-stat-title { font-size: 10px; color: var(--text-muted); }
  .ov-stat-val { font-size: 16px; font-weight: 800; font-family: var(--font-mono); line-height: 1.2; }
  .ov-stat-sub { font-size: 9px; color: var(--text-muted); }
  .ov-bottom { display: grid; grid-template-columns: 1.15fr 1fr; gap: 12px; }
  .ov-right-col { display: flex; flex-direction: column; gap: 12px; }
  .ov-cam-wrap { position: relative; border-radius: 10px; overflow: hidden; background: #1a2744; border: 1px solid var(--border-light); min-height: 280px; }
  .ov-cam-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.88; }
  .ov-cam-top { position: absolute; top: 0; left: 0; right: 0; height: 26px; background: linear-gradient(to bottom, rgba(5, 15, 40, 0.75) 0%, transparent 100%); display: flex; align-items: flex-start; padding: 6px 10px 0; z-index: 11; }
  .ov-rec { display: flex; align-items: center; gap: 4px; font-size: 9px; font-family: var(--font-mono); font-weight: bold; color: #f87171; letter-spacing: 1px; }
  .ov-rec-dot { width: 7px; height: 7px; border-radius: 50%; background: #ef4444; animation: blink-red 1s infinite; }
  @keyframes blink-red { 0%, 100% { opacity: 1; } 50% { opacity: 0.2; } }
  .ov-cam-btm { position: absolute; bottom: 0; left: 0; right: 0; height: 28px; background: linear-gradient(to top, rgba(5, 15, 40, 0.85) 0%, transparent 100%); display: flex; align-items: flex-end; padding: 0 10px 5px; justify-content: space-between; z-index: 11; }
  .ov-cam-badge { background: rgba(15, 23, 42, 0.82); backdrop-filter: blur(4px); padding: 2px 8px; border-radius: 4px; font-size: 9px; font-family: var(--font-mono); color: #e2e8f0; }
  .ov-yolo { position: absolute; border-style: solid; border-width: 2px; transition: all 0.3s ease; }
  .ov-yolo-lbl { position: absolute; top: -18px; left: -2px; color: #fff; font-size: 8px; font-weight: bold; padding: 1px 5px; border-radius: 2px 2px 0 0; white-space: nowrap; }
  .ov-alarm-scroll { flex: 1; overflow-y: auto; padding-right: 2px; max-height: 320px; }
  .ov-alarm-row { padding: 8px 11px; border: 1px solid var(--border-light); border-radius: 7px; background: var(--bg-input); margin-bottom: 7px; }
  .ov-trend-chart { height: 200px; display: flex; flex-direction: column; gap: 8px; }
  .ov-trend-bar-row { display: flex; align-items: flex-end; gap: 6px; height: 120px; padding-top: 8px; }
  .ov-trend-bar { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; justify-content: flex-end; }
  .ov-trend-bar-fill { width: 100%; border-radius: 4px 4px 0 0; min-height: 4px; transition: height 0.8s ease; }
  .ov-trend-bar-label { font-size: 9px; color: var(--text-muted); }
  .net-adapter-grid-card { border: 1px solid var(--border-light); background-color: var(--bg-input, #f8fafc); transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); cursor: pointer; padding: 20px; border-radius: 10px; display: flex; gap: 16px; }
  .net-adapter-grid-card:hover { border-color: var(--color-primary); background-color: aliceblue; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(2, 132, 199, 0.1); }
  .ping-logs-terminal { font-family: monospace; font-size: 11px; background-color: #020617; color: #10b981; }
  .page-stack { display: flex; flex-direction: column; gap: 20px; }
  .page-grid-2 { display: grid; grid-template-columns: 1.2fr 1fr; gap: 24px; align-items: start; }
  .page-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; }
  .hover-glow:hover { box-shadow: var(--shadow-glow); }
  .sys-modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 999; }
  .sys-glass-modal { background: rgba(255, 255, 255, 0.9); backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.5); box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1); border-radius: 12px; width: 440px; max-width: 90%; padding: 24px; }
  .sys-banner-success { background-color: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.2); color: var(--color-success); padding: 10px 16px; border-radius: 6px; font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 10px; margin-bottom: 16px; }
  .badge-authorized { padding: 4px 10px; background-color: rgba(16, 185, 129, 0.08); color: var(--color-success); font-size: 11px; font-weight: 700; border-radius: 6px; display: inline-flex; align-items: center; gap: 6px; border: 1px solid rgba(16, 185, 129, 0.2); }
  .badge-unauthorized { padding: 4px 10px; background-color: rgba(239, 68, 68, 0.08); color: var(--color-danger); font-size: 11px; font-weight: 700; border-radius: 6px; display: inline-flex; align-items: center; gap: 6px; border: 1px solid rgba(239, 68, 68, 0.2); }

  .el-card { background-color: var(--bg-card); border-radius: 12px; border: 1px solid var(--border-light); box-shadow: var(--shadow-sm); }
  .el-card__body { padding: 20px; }
  .el-button--primary { --el-button-bg-color: var(--color-primary); --el-button-border-color: var(--color-primary); --el-button-hover-bg-color: var(--color-primary-hover); --el-button-hover-border-color: var(--color-primary-hover); }
  .el-input__wrapper, .el-select__wrapper { background-color: var(--bg-input); box-shadow: 0 0 0 1px var(--border-color) inset; border-radius: 6px; }
  .el-form-item__label { color: var(--text-secondary); font-size: 13px; font-weight: 500; }
  .el-table { --el-table-header-bg-color: var(--bg-input); --el-table-border-color: var(--border-light); font-size: 13px; }
  .el-table th.el-table__cell { color: var(--text-secondary); font-weight: 600; }
  .el-dialog { border-radius: 12px; }
  .el-pagination { --el-pagination-button-bg-color: var(--bg-card); }
`

const out = `/** edge_node 原型页面样式（tech-card / btn / form 等） */\n.edge-prototype {\n${vars}\n${components}\n${extras}\n}\n`

const target = path.join(__dirname, '../src/views/edgeNode/styles/edge-prototype.scss')
fs.writeFileSync(target, out)
console.log('written', target, out.length)
