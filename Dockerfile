FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.mjs storage.mjs ./
COPY public ./public
ENV PORT=8080
ENV HUDDLE_DATA_DIR=/tmp/huddle-data
USER node
EXPOSE 8080
CMD ["node","server.mjs"]
