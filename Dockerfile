FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production PORT=2027 BINGO_DATA=/data/cards.json BINGO_STATIC=/app/dist
EXPOSE 2027
CMD ["node", "server.mjs"]
