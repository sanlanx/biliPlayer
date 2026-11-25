FROM node:22-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY --chown=node:node package.json server.js seed.json ./
COPY --chown=node:node public ./public
RUN mkdir /app/data && chown node:node /app/data
USER node
ENV PORT=3000 DATA_DIR=/app/data
VOLUME ["/app/data"]
EXPOSE 3000
CMD ["node","server.js"]
