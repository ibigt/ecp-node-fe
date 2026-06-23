# 边缘智算平台

边缘节点管理前端，基于 Vue 3 + Vite + Element Plus，页面逻辑对齐 `边缘节点原型/`（当前以 mock 数据驱动）。

## 功能

- 登录 / 退出（RSA 密码加密）
- 边缘节点：首页、AI 管理、终端、告警、数据、网络、系统配置
- 用户管理（本地 mock，与原型一致）

## 开发

```bash
cp .env.example .env
npm install
npm run dev
```

默认访问：http://localhost:3005

登录成功后进入 `/home`。

## 构建

```bash
npm run build
npm run preview
```

## Docker 部署

```bash
docker build -t zce-edge-node-fe .
docker run -p 8080:80 zce-edge-node-fe
```

访问：http://localhost:8080

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `VITE_DEV_PORT` | 开发端口 | `3005` |
| `VITE_API_PROXY_TARGET` | 登录 / 系统管理接口代理（`/login`、`/user` 等） | `http://172.171.113.88:8088` |
| `VITE_EDGE_NODE_API_PROXY_TARGET` | 边缘节点接口代理（`/api/*`，预留；页面当前使用 mock） | `http://172.171.113.84:8080` |

生产环境通过 `nginx.conf` 将登录及系统管理请求转发至上述后端。
