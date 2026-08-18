import { AlertTriangle } from "lucide-react";

export default function AlarmFilterBar({
  filters,
  setFilters,
  deviceList,
  onSubmit,
  onReset,
  error,
  idPrefix = "alarm"
}) {
  return (
    <div className="tech-card alarm-filter-card">
      <form className="alarm-filter-form" onSubmit={onSubmit} noValidate>
        <div className="alarm-filter-field">
          <span className="form-label">监控设备:</span>
          <select
            className="form-select"
            value={filters.selectedSource}
            onChange={event => setFilters(previous => ({ ...previous, selectedSource: event.target.value }))}
          >
            {deviceList.map(device => <option key={device.id} value={device.id}>{device.name}</option>)}
          </select>
        </div>

        <div className="alarm-filter-field alarm-time-field">
          <span className="form-label">报警时段:</span>
          <div className="alarm-date-range">
            <input
              type="datetime-local"
              className="form-input"
              value={filters.dateStart}
              onChange={event => setFilters(previous => ({ ...previous, dateStart: event.target.value }))}
            />
            <span>至</span>
            <input
              type="datetime-local"
              className="form-input"
              value={filters.dateEnd}
              onChange={event => setFilters(previous => ({ ...previous, dateEnd: event.target.value }))}
            />
          </div>
        </div>

        <div className="alarm-filter-field">
          <label className="form-label" htmlFor={`${idPrefix}-confidence-threshold`}>最低置信度（%）:</label>
          <input
            id={`${idPrefix}-confidence-threshold`}
            type="number"
            min="0"
            max="100"
            step="1"
            className="form-input alarm-confidence-input"
            placeholder="不限制"
            value={filters.confidenceThreshold}
            onChange={event => setFilters(previous => ({ ...previous, confidenceThreshold: event.target.value }))}
          />
        </div>

        <div className="alarm-filter-field">
          <label className="form-label" htmlFor={`${idPrefix}-confirmed-status`}>核销状态:</label>
          <select
            id={`${idPrefix}-confirmed-status`}
            className="form-select alarm-confirmed-select"
            value={filters.confirmedStatus}
            onChange={event => setFilters(previous => ({ ...previous, confirmedStatus: event.target.value }))}
          >
            <option value="all">全部</option>
            <option value="unconfirmed">未核销</option>
            <option value="confirmed">已核销</option>
          </select>
        </div>

        <div className="alarm-filter-actions">
          <button type="submit" className="btn btn-primary btn-sm">查询</button>
          <button type="button" onClick={onReset} className="btn btn-secondary btn-sm">重置</button>
        </div>
      </form>
      {error && <div className="alarm-filter-error"><AlertTriangle size={14} />{error}</div>}
    </div>
  );
}
