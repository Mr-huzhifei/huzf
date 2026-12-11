# 飞星阁｜个人导航与在线工具箱

飞星阁是一个以静态 HTML、CSS 和 JavaScript 构建的个人导航站，提供分类书签、聚合搜索、实时天气、今日诗词，以及数款可在浏览器中使用的工具。

## 页面与功能

| 地址（站点根路径） | 页面 | 功能 |
|---|---|---|
| `/` | 导航主页 | 分类网址导航、聚合搜索、书签筛选（按 `/` 快速聚焦）、天气预报、今日诗词、日夜模式 |
| `/img/` | 图片工具箱 | 图片压缩、裁剪、旋转、去背、加水印、格式转换、表情包制作等 |
| `/tpsf/` | 图片快速缩放 | 在浏览器中调整图片尺寸与比例 |
| `/ico/` | ICO 图标生成 | 生成多尺寸 ICO 网站图标 |
| `/game/` | SBTI 人格测试 | 趣味人格测试小游戏 |
| `/birthday/` | 生日页面 | 生日祝福页面 |
| `/sponsor.html` | 关于与联系 | 项目介绍及联系方式 |

网页源码位于 `html/`。页面及静态资源由 Nginx 提供；容器使用 `Dockerfile` 构建，Compose 配置用于本地或服务器运行。

## 本地预览（Windows）

双击根目录的 `start.bat`，按脚本提示启动本地预览。默认访问地址为 `http://127.0.0.1:8088`。

也可以使用 Docker：

```bash
docker compose up -d --build
```

容器端口默认只绑定到宿主机 `127.0.0.1:8088`，适合放在 Nginx 反向代理之后，不会直接监听公网接口。停止服务：

```bash
docker compose down
```

## 部署到服务器

1. 安装 Docker 和 Docker Compose，并将仓库克隆到服务器：

   ```bash
   git clone https://github.com/Mr-huzhifei/huzf.git
   cd huzf
   docker compose up -d --build
   ```

2. 在服务器 Nginx 或宝塔面板中配置反向代理，目标设为 `http://127.0.0.1:8088`；按需配置域名和 HTTPS 证书。
3. 后续网页更新后，在仓库目录拉取代码并重建容器：

   ```bash
   git pull
   docker compose up -d --build
   ```

Compose 配置将 `html/` 和 `conf/nginx.conf` 以只读方式挂载到容器。修改网页静态文件后通常无需重建即可生效；修改 Docker 镜像内容或 Nginx 配置时，重新执行 `docker compose up -d --build`。

常用排查命令：

```bash
docker compose ps
docker compose logs -f huzf-web
```

## 天气服务说明

主页天气由浏览器端脚本请求天气与 IP 定位服务，定位失败时使用默认城市。天气卡片展示当前温度、天气状况和未来预报；点击卡片可打开详情。天气接口密钥会随前端代码发送给访问者，前端内的编码或混淆不能保护密钥。若服务商支持域名白名单、配额或受限密钥，请在服务商控制台启用相应保护，并定期检查用量。

## 项目结构

```text
.
├── conf/nginx.conf       # Nginx 配置
├── Dockerfile            # 静态站点镜像
├── docker-compose.yml    # 本地/服务器容器配置
└── html/                 # 网站页面、样式、脚本及资源
```

## GitHub Pages

GitHub Pages 是否可用于当前仓库，取决于仓库可见性、账户方案及 Pages 配置。若要启用，请在仓库的 **Settings → Pages** 中检查可用的发布源和构建目录；本项目的 Pages 发布配置需与服务器 Docker 部署方式分别维护。
