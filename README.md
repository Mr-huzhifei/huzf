# 飞星阁个人导航与工具箱

静态网站源码及 GitHub Pages 发布文件位于 [`docs/`](docs/)。每次更新网站后，将 `html/` 的改动同步到 `docs/`，再推送到 `main`。

## GitHub Pages

仓库保持公开。Pages 发布目录配置为 `main` 分支的 `/docs`。站点地址：<https://mr-huzhifei.github.io/huzf/>。

公开部署有意排除 FinalShell 激活码生成器及对应图标；网页中的天气功能保留。

## Docker 本地/服务器部署

```bash
docker compose up -d --build
```

容器默认绑定 `127.0.0.1:8088`，可配合 Nginx 反向代理使用。
