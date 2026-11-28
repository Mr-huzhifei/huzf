@echo off
setlocal
chcp 65001 >nul
title Feixingge Navigation Portal (127.0.0.1:8088)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js not found in PATH. Opening html\index.html directly...
    start "" "%~dp0html\index.html"
    exit /b 0
)

netstat -ano | findstr /R /C:":8088 .*LISTENING" >nul 2>nul
if not errorlevel 1 (
    echo [INFO] Port 8088 is already running. Opening http://127.0.0.1:8088 ...
    start "" "http://127.0.0.1:8088"
    exit /b 0
)

echo [INFO] Starting local preview server on http://127.0.0.1:8088 ...
start "" "http://127.0.0.1:8088"
node -e "const http=require('http'),fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'html'),m={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.svg':'image/svg+xml','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2'};http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'||u.endsWith('/'))u+='index.html';const t=path.resolve(root,u.replace(/^\/+/,''));if(t!==root&&!t.startsWith(root+path.sep)){s.writeHead(403);return s.end();}fs.readFile(t,(e,b)=>{if(e){s.writeHead(404);return s.end('Not found');}s.writeHead(200,{'Content-Type':m[path.extname(t).toLowerCase()]||'application/octet-stream'});s.end(b);});}).listen(8088,'127.0.0.1',()=>console.log('Listening on http://127.0.0.1:8088'));"
pause
