# EasyPin 部署说明

> 残疾人求职平台 — 包含后端 API、企业端（web-b）、管理后台（web-p）、C端小程序（miniprogram）四个子系统。

---

## 目录

1. [系统架构](#1-系统架构)
2. [环境要求](#2-环境要求)
3. [本地开发环境](#3-本地开发环境)
4. [生产部署](#4-生产部署)
5. [环境变量说明](#5-环境变量说明)
6. [数据库管理](#6-数据库管理)
7. [小程序发布](#7-小程序发布)
8. [常见问题](#8-常见问题)

---

## 1. 系统架构

```
┌─────────────────────────────────────────────────────┐
│                      Nginx                          │
│  /        → web-p (管理后台, dist)                   │
│  /b/      → web-b (企业端, dist)                     │
│  /api/    → FastAPI 后端 (:8000)                     │
│  /uploads → 静态文件目录                              │
└─────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────────┐
│  FastAPI        │────▶│  PostgreSQL       │
│  (uvicorn)      │     │  数据库            │
│  :8000          │     └──────────────────┘
└─────────────────┘

微信小程序（miniprogram）直接请求 API 域名
```

| 子系统 | 技术栈 | 访问地址（开发） |
|--------|--------|----------------|
| 后端 API | Python FastAPI + PostgreSQL | http://localhost:8000 |
| 企业端 web-b | Vue 3 + Vite + Element Plus | http://localhost:5174 |
| 管理后台 web-p | Vue 3 + Vite + Element Plus | http://localhost:5175 |
| C端小程序 | uni-app (微信小程序) | 微信开发者工具 |

---

## 2. 环境要求

| 依赖 | 最低版本 | 说明 |
|------|---------|------|
| Python | 3.11+ | 后端运行环境 |
| Node.js | 18+ | 前端构建 |
| PostgreSQL | 14+ | 主数据库 |
| npm / pnpm | npm 9+ | 前端包管理 |
| 微信开发者工具 | 最新版 | 小程序调试/发布 |

> Redis **不需要**，项目仅使用 PostgreSQL。

---

## 3. 本地开发环境

### 3.1 克隆与初始化

```bash
# 进入项目根目录
cd C:/Users/happyelements/easypin
```

### 3.2 创建 PostgreSQL 数据库

```sql
-- 使用 psql 或 pgAdmin 执行
CREATE DATABASE easypin;
CREATE USER easypin_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE easypin TO easypin_user;
```

### 3.3 配置后端环境变量

```bash
# 编辑 backend/.env
cp backend/.env.example backend/.env   # 如有示例文件
# 或直接编辑 backend/.env
```

`backend/.env` 内容（参考第5节）：

```env
DATABASE_URL=postgresql+asyncpg://easypin_user:your_password@localhost:5432/easypin
JWT_SECRET=请替换为随机长字符串
ALLOWED_ORIGINS=["http://localhost:5174","http://localhost:5175"]
UPLOAD_DIR=./uploads
WECHAT_APPID=
WECHAT_SECRET=
```

### 3.4 启动后端

```bash
cd backend

# 创建虚拟环境（推荐）
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 执行数据库迁移（首次必须）
alembic upgrade head

# 启动开发服务器
uvicorn app.main:app --reload --port 8000
```

接口文档：http://localhost:8000/docs

### 3.5 启动企业端 web-b

```bash
cd web-b
npm install
npm run dev
# 访问 http://localhost:5174
```

### 3.6 启动管理后台 web-p

```bash
cd web-p
npm install
npm run dev
# 访问 http://localhost:5175
```

### 3.7 启动 C端小程序

```bash
cd miniprogram
npm install
npm run dev:mp-weixin
```

然后打开**微信开发者工具** → 导入项目 → 选择 `miniprogram/dist/dev/mp-weixin` 目录。

---

## 4. 生产部署

### 4.1 服务器要求

- 操作系统：Ubuntu 22.04 LTS（推荐）
- 内存：4GB+
- 磁盘：40GB+（含上传文件）

### 4.2 安装系统依赖

```bash
sudo apt update
sudo apt install -y python3.11 python3.11-venv python3-pip \
    nodejs npm nginx postgresql postgresql-contrib
```

### 4.3 部署后端

```bash
# 克隆代码到服务器
git clone <repo> /var/www/easypin
cd /var/www/easypin/backend

# 创建虚拟环境
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 配置生产环境变量
cp .env.example .env
nano .env  # 填写生产配置

# 数据库迁移
alembic upgrade head

# 创建 uploads 目录
mkdir -p uploads
```

#### 使用 systemd 管理后端进程

创建服务文件 `/etc/systemd/system/easypin-api.service`：

```ini
[Unit]
Description=EasyPin FastAPI Backend
After=network.target postgresql.service

[Service]
Type=exec
User=www-data
WorkingDirectory=/var/www/easypin/backend
ExecStart=/var/www/easypin/backend/.venv/bin/uvicorn app.main:app \
    --host 127.0.0.1 \
    --port 8000 \
    --workers 4
Restart=always
RestartSec=5
Environment=PYTHONUNBUFFERED=1

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable easypin-api
sudo systemctl start easypin-api
sudo systemctl status easypin-api
```

### 4.4 构建前端

```bash
cd /var/www/easypin

# 构建企业端
cd web-b && npm install && npm run build
# 产物在 web-b/dist/

# 构建管理后台
cd ../web-p && npm install && npm run build
# 产物在 web-p/dist/
```

### 4.5 配置 Nginx

创建 `/etc/nginx/sites-available/easypin`：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 上传文件大小限制
    client_max_body_size 20M;

    # 后端 API 反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 60s;
    }

    # 静态上传文件
    location /uploads/ {
        alias /var/www/easypin/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # 企业端（B端）
    location /b/ {
        alias /var/www/easypin/web-b/dist/;
        try_files $uri $uri/ /b/index.html;
    }

    # 管理后台（P端）— 根路径
    location / {
        root /var/www/easypin/web-p/dist;
        try_files $uri $uri/ /index.html;
    }
}
```

> 如果 web-b 部署在单独子域名（如 `b.your-domain.com`），调整 `location /b/` 为独立 `server` 块，并更新 `ALLOWED_ORIGINS`。

```bash
sudo ln -s /etc/nginx/sites-available/easypin /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 配置 HTTPS（推荐）

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

### 4.6 前端 API 地址配置

生产构建时前端通过 Nginx 反向代理访问 `/api`，无需修改代码。

若企业端部署在独立域名，需在 `web-b/vite.config.ts` 的 build 阶段配置 `VITE_API_BASE`，或在 `src/api/http.ts` 修改 `baseURL`：

```ts
// 生产环境指向 API 域名
baseURL: import.meta.env.VITE_API_BASE || '/api/b'
```

---

## 5. 环境变量说明

| 变量名 | 必填 | 默认值 | 说明 |
|--------|------|--------|------|
| `DATABASE_URL` | ✅ | — | PostgreSQL 连接串，格式 `postgresql+asyncpg://user:pass@host:port/db` |
| `JWT_SECRET` | ✅ | — | JWT 签名密钥，**生产环境必须替换**，建议 64 位随机字符串 |
| `JWT_ALGORITHM` | — | `HS256` | JWT 算法，无需修改 |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | — | `60` | Access Token 有效期（分钟） |
| `REFRESH_TOKEN_EXPIRE_DAYS` | — | `7` | Refresh Token 有效期（天） |
| `UPLOAD_DIR` | — | `./uploads` | 上传文件存储目录（绝对路径更安全） |
| `ALLOWED_ORIGINS` | ✅ | — | CORS 允许来源，JSON 数组格式 |
| `WECHAT_APPID` | — | — | 微信小程序 AppID（小程序登录时必填） |
| `WECHAT_SECRET` | — | — | 微信小程序 AppSecret |

生成强密钥：

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

---

## 6. 数据库管理

### 常用 Alembic 命令

```bash
cd backend
source .venv/bin/activate

# 应用所有迁移（部署时执行）
alembic upgrade head

# 查看当前版本
alembic current

# 查看迁移历史
alembic history

# 回滚一个版本
alembic downgrade -1

# 新增模型后生成迁移文件
alembic revision --autogenerate -m "add new table"
```

### 数据库备份

```bash
# 备份
pg_dump -U easypin_user -h localhost easypin > backup_$(date +%Y%m%d).sql

# 恢复
psql -U easypin_user -h localhost easypin < backup_20260101.sql
```

### 初始化平台管理员（首次部署）

```bash
cd backend
source .venv/bin/activate
python -c "
import asyncio
from app.database import SessionLocal
from app.models.admin import AdminUser
from app.services.auth import hash_password

async def create_admin():
    async with SessionLocal() as db:
        admin = AdminUser(
            username='admin',
            password_hash=hash_password('Admin@123456'),
            name='超级管理员',
            role='SUPER_ADMIN',
        )
        db.add(admin)
        await db.commit()
        print('管理员创建成功')

asyncio.run(create_admin())
"
```

---

## 7. 小程序发布

1. 在[微信公众平台](https://mp.weixin.qq.com)注册小程序，获取 `AppID` 和 `AppSecret`
2. 填入 `backend/.env` 的 `WECHAT_APPID` 和 `WECHAT_SECRET`
3. 在微信公众平台 → 开发 → 服务器域名，添加 API 域名（需 HTTPS）
4. 构建正式包：

```bash
cd miniprogram
npm run build:mp-weixin
```

5. 使用微信开发者工具打开 `dist/build/mp-weixin`，点击**上传**，在公众平台提交审核

---

## 8. 常见问题

**Q: `alembic upgrade head` 报错 `connection refused`**
> 检查 PostgreSQL 是否启动，`DATABASE_URL` 中的主机、端口、用户名、密码是否正确。

**Q: 上传图片返回 404**
> 确认 `UPLOAD_DIR` 目录存在且有写权限；Nginx 的 `alias` 路径与 `UPLOAD_DIR` 一致。

**Q: CORS 错误**
> 将前端域名（含协议和端口）加入 `ALLOWED_ORIGINS`，格式为 JSON 数组：
> `ALLOWED_ORIGINS=["https://b.your-domain.com","https://your-domain.com"]`

**Q: 企业注册后状态一直是"审核中"**
> 登录管理后台（web-p），进入**企业管理** → 找到对应企业 → 点击**审核通过**。

**Q: JWT Token 过期时间如何调整**
> 修改 `.env` 中的 `ACCESS_TOKEN_EXPIRE_MINUTES`（默认 60 分钟）。

**Q: 小程序请求失败**
> 检查微信公众平台是否配置了合法域名；API 域名必须是 HTTPS。
