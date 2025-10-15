FROM node:lts-slim

WORKDIR /app

COPY server/package*.json ./

RUN npm install

COPY server/src ./src
COPY server/eslint.config.mjs ./
COPY server/tsconfig*.json ./
COPY server/.env ./

RUN npm run build 

EXPOSE 5000

CMD ["npm", "run", "start"]