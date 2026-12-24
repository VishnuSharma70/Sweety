FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY client ./client
COPY server ./server
COPY tests ./tests
COPY shared.js vite.config.js ./
RUN npm run build
USER node
EXPOSE 3000
CMD ["npm","start"]
