FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY bin ./bin
COPY src ./src
RUN mkdir -p /app/data
EXPOSE 4173
CMD ["node", "bin/open-profound.mjs", "serve", "--port", "4173"]
