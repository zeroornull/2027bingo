# 2027 Bingo

免费的 2027 宾果卡。朋友在 5×5 格子上写下对你这一年的预测，你用私人管理链接决定哪些公开。不需要注册。

线上：https://bingo.173114.xyz/

公开链接可以发给群聊。管理链接是唯一的钥匙，丢了站点不能找回。中心格是 FREE SPACE。从 2027 年 1 月 1 日起可以把已经发生的格子标成完成，横、竖、斜连成五格算宾果。

## 本机

需要 Node.js 22。

```sh
npm install
npm run build
npm start
```

浏览器打开 http://127.0.0.1:2027 。`npm start` 运行 `node server.mjs`，监听 `0.0.0.0`，端口默认 2027（`PORT`）。卡片文件默认是进程工作目录下的 `data/cards.json`（`BINGO_DATA`）。静态目录默认 `dist`（`BINGO_STATIC`）。

只改界面时可以热更新：服务已经在 2027 上时，另开 `npm run dev`。Vite 在 5173，并把 `/api` 代理到 `http://127.0.0.1:2027`。

## 部署

推到 `main` 后，GitHub Actions 构建镜像，推到 `ghcr.io/zeroornull/2027bingo`，标签是 `latest` 和该次提交的 sha。

集群清单是 `k8s/bingo.yaml`，命名空间 `dev`。一个副本，Service 端口 2027，`bingo-data` 卷挂在 `/data`。Traefik 把 https://bingo.173114.xyz/ 指到这个 Service。镜像拉取策略是 `Always`。

```sh
kubectl apply -f k8s/bingo.yaml
kubectl -n dev rollout restart deployment/bingo
kubectl -n dev rollout status deployment/bingo
```

只保留一个副本。卡片写在这个 Pod 的 `/data/cards.json` 上，预测限流的计数也只在这个进程的内存里。两者都不在副本之间共享。没有 `/data` 卷的话，Pod 一重启卡片就没了。

本机查看集群里的服务：`kubectl -n dev port-forward svc/bingo 2027:2027`。

## 页面

创建、点子、生成器、玩法、模板、预测、关于、隐私、条款。

- 公开卡片：`/b/:slug`
- 管理卡片：`/manage/:slug`
- 中文路径前缀：`/zh`

四套皮肤：Cozy Vintage、Y2K Pop、Midnight Stars、Minimal Editorial。样式在 `public/styles.css`，没有组件库。
