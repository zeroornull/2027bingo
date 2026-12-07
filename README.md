# 2027 Bingo

免费的 2027 宾果卡。朋友在 5×5 格子上写下对你这一年的预测，你用私人管理链接决定哪些公开。不需要注册。

公开链接可以发给群聊。管理链接是唯一的钥匙，丢了站点不能找回。标记格子完成从 2027 年 1 月 1 日开始。

界面是 Svelte，构建好的静态文件由同一个 Node 进程提供，连同 `/api`。进程是 `node server.mjs`。不是 Servlet，也不是 Next.js。

## 本机

需要 Node.js 22。

```sh
npm install
npm run build
npm start
```

浏览器打开 http://127.0.0.1:2027 。`npm start` 运行 `node server.mjs`，监听 `0.0.0.0`，端口默认 2027（可用 `PORT` 覆盖）。卡片文件默认是进程工作目录下的 `data/cards.json`，可用 `BINGO_DATA` 覆盖。静态目录默认 `dist`，可用 `BINGO_STATIC` 覆盖。

只改界面时可以热更新：服务已经在 2027 上时，另开 `npm run dev`，Vite 在 5173，并把 `/api` 代理到 `http://127.0.0.1:2027`。

## 部署

```sh
docker build -t 2027bingo:local .
kubectl apply -f k8s/bingo.yaml
```

镜像里 `PORT=2027`、`BINGO_DATA=/data/cards.json`、`BINGO_STATIC=/app/dist`。进程是 `node server.mjs`。

清单里是一个 Deployment（1 个副本）、端口 2027 的 Service，以及挂到 `/data` 的 PVC。镜像名是 `2027bingo:local`，`imagePullPolicy: IfNotPresent`，需要先导入到 k3s 能看到的地方。本机查看可以用 `kubectl port-forward svc/bingo 2027:2027`。

只保留一个副本：卡片写在 Pod 里的一个 JSON 文件上（`/data/cards.json`），请求限流的计数也只在这个进程的内存里。两者都不在副本之间共享。k3s 必须挂上 `/data` 卷，不然 Pod 一重启卡片就没了。

## 页面

创建、点子、生成器、玩法、模板、预测、关于、隐私、条款。

- 公开卡片：`/b/:slug`
- 管理卡片：`/manage/:slug`

四套皮肤：Cozy Vintage、Y2K Pop、Midnight Stars、Minimal Editorial。样式在 `public/styles.css`，没有组件库。
