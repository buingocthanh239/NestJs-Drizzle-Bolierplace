# Stage 1: Build
FROM node:20-alpine AS builder

ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /home/node

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

COPY . .
RUN yarn build

# Stage 2: Production
FROM node:20-alpine AS production

LABEL maintainer="thanhbn"

ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /home/node

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --production && yarn cache clean

COPY --from=builder /home/node/dist ./dist
COPY --from=builder /home/node/src/database/migrations ./src/database/migrations

EXPOSE 3000

CMD ["node", "dist/main.js"]
