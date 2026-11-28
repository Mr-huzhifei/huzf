FROM nginx:alpine

ENV TZ=Asia/Shanghai

COPY conf/nginx.conf /etc/nginx/nginx.conf
COPY html/ /usr/share/nginx/html/

EXPOSE 80
