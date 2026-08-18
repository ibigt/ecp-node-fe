import { useState } from "react";
import { CheckCircle2, Edit3, Plus, Trash2, User, X } from "lucide-react";

const INITIAL_USERS = [
  { id: "usr-01", username: "admin", role: "管理员 (Admin)", email: "admin@platform-service.com", status: "active", regDate: "2026-01-01" },
  { id: "usr-02", username: "operator_01", role: "操作员 (Operator)", email: "op1@platform-service.com", status: "active", regDate: "2026-03-12" },
  { id: "usr-03", username: "guest_visitor", role: "只读访客 (Guest)", email: "guest@platform-service.com", status: "active", regDate: "2026-05-18" }
];

const ROLE_OPTIONS = [
  { value: "管理员 (Admin)", label: "管理员 (拥有完全配置读写指令权限)" },
  { value: "操作员 (Operator)", label: "操作员 (支持设备数据控制与核销告警)" },
  { value: "只读访客 (Guest)", label: "只读访客 (仅支持大屏数据查看与只读检索)" }
];

const EMPTY_ACCOUNT_FORM = {
  username: "",
  role: "操作员 (Operator)",
  email: "",
  status: "active"
};

const getStatusLabel = status => status === "active" ? "● 启用状态" : "● 停用状态";

export default function UserManagement() {
  const [users, setUsers] = useState(INITIAL_USERS);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [accountForm, setAccountForm] = useState(EMPTY_ACCOUNT_FORM);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const isEditing = Boolean(editingUserId);

  const showSuccessMessage = message => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(""), 1800);
  };

  const openCreateModal = () => {
    setEditingUserId(null);
    setAccountForm({ ...EMPTY_ACCOUNT_FORM });
    setFormError("");
    setAccountModalOpen(true);
  };

  const openEditModal = user => {
    setEditingUserId(user.id);
    setAccountForm({
      username: user.username,
      role: user.role,
      email: user.email === "无" ? "" : user.email,
      status: user.status || "active"
    });
    setFormError("");
    setAccountModalOpen(true);
  };

  const closeAccountModal = () => {
    setAccountModalOpen(false);
    setEditingUserId(null);
    setAccountForm({ ...EMPTY_ACCOUNT_FORM });
    setFormError("");
  };

  const updateAccountForm = (key, value) => {
    setAccountForm(previous => ({ ...previous, [key]: value }));
    if (formError) setFormError("");
  };

  const handleAccountSubmit = event => {
    event.preventDefault();
    const username = accountForm.username.trim();
    const email = accountForm.email.trim();

    if (!username) {
      setFormError("账户登录用户名不能为空");
      return;
    }

    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      setFormError("请输入有效的联系人电子邮箱");
      return;
    }

    if (!isEditing && users.some(user => user.username.toLowerCase() === username.toLowerCase())) {
      setFormError("该账户登录用户名已存在，请更换后重试");
      return;
    }

    if (isEditing) {
      setUsers(previous => previous.map(user => user.id === editingUserId
        ? { ...user, role: accountForm.role, email: email || "无", status: accountForm.status }
        : user
      ));
      closeAccountModal();
      showSuccessMessage("账户信息已修改");
      return;
    }

    setUsers(previous => [...previous, {
      id: `usr-${Date.now()}`,
      username,
      role: accountForm.role,
      email: email || "无",
      status: "active",
      regDate: new Date().toISOString().split("T")[0]
    }]);
    closeAccountModal();
    showSuccessMessage("新账户创建成功");
  };

  const handleDeleteUser = id => {
    if (id === "usr-01") {
      alert("不能删除主管理员 (admin) 账户！");
      return;
    }
    setUsers(previous => previous.filter(user => user.id !== id));
    showSuccessMessage("账户已删除");
  };

  return (
    <div className="user-management-page">
      <div className="tech-card user-management-card">
        <div className="card-header user-management-header">
          <div className="card-title">
            <User size={16} style={{ color: "var(--color-primary)" }} />
            <span>网关访问账户及权限管理</span>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
            <Plus size={14} />
            <span>创建账户</span>
          </button>
        </div>

        {successMessage && (
          <div className="user-management-success">
            <CheckCircle2 size={14} />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="user-management-table-wrap">
          <table className="tech-table user-management-table">
            <thead>
              <tr>
                <th>用户名</th>
                <th>系统角色</th>
                <th>联系邮箱</th>
                <th>账户状态</th>
                <th>注册日期</th>
                <th style={{ textAlign: "right" }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td style={{ fontWeight: "bold" }}>{user.username}</td>
                  <td>{user.role}</td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>{user.email}</td>
                  <td>
                    <span className={`user-account-status ${user.status}`}>
                      {getStatusLabel(user.status)}
                    </span>
                  </td>
                  <td style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text-secondary)" }}>{user.regDate}</td>
                  <td>
                    <div className="user-management-actions">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditModal(user)}>
                        <Edit3 size={13} />
                        <span>修改</span>
                      </button>
                      <button
                        type="button"
                        className="user-delete-button"
                        onClick={() => handleDeleteUser(user.id)}
                        aria-label={`删除账户 ${user.username}`}
                        title={`删除账户 ${user.username}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {accountModalOpen && (
        <div
          className="user-account-modal-overlay"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) closeAccountModal();
          }}
        >
          <div className="user-account-modal" role="dialog" aria-modal="true" aria-labelledby="user-account-modal-title">
            <div className="user-account-modal-header">
              <div>
                <h3 id="user-account-modal-title">{isEditing ? "修改账户" : "创建账户"}</h3>
                <p>{isEditing ? "修改账户角色、联系邮箱和启用状态" : "创建当前网关的访问账户"}</p>
              </div>
              <button type="button" className="user-account-close" onClick={closeAccountModal} aria-label="关闭账户弹窗">
                <X size={17} />
              </button>
            </div>

            {formError && <div className="user-account-form-error">{formError}</div>}

            <form className="user-account-form" onSubmit={handleAccountSubmit}>
              <label className="form-group">
                <span className="form-label">账户登录用户名</span>
                <input
                  type="text"
                  className="form-input"
                  placeholder="例如：worker01"
                  value={accountForm.username}
                  onChange={event => updateAccountForm("username", event.target.value)}
                  disabled={isEditing}
                  required
                />
              </label>

              <label className="form-group">
                <span className="form-label">指定角色权限</span>
                <select className="form-select" value={accountForm.role} onChange={event => updateAccountForm("role", event.target.value)}>
                  {ROLE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>

              <label className="form-group">
                <span className="form-label">联系人电子邮箱</span>
                <input
                  type="email"
                  className="form-input"
                  placeholder="email@address.com"
                  value={accountForm.email}
                  onChange={event => updateAccountForm("email", event.target.value)}
                />
              </label>

              {isEditing ? (
                <label className="form-group">
                  <span className="form-label">账户状态</span>
                  <select className="form-select" value={accountForm.status} onChange={event => updateAccountForm("status", event.target.value)}>
                    <option value="active">启用</option>
                    <option value="inactive">停用</option>
                  </select>
                </label>
              ) : (
                <div className="user-account-default-status">
                  新账户创建后默认处于“启用”状态
                </div>
              )}

              <div className="user-account-modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeAccountModal}>取消</button>
                <button type="submit" className="btn btn-primary">{isEditing ? "保存修改" : "确认创建"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
