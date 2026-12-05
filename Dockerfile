FROM node:26.11.1-bookworm

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN chown node:node /app
USER node

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node app ./app
COPY --chown=node:node lib ./lib
COPY --chown=node:node tsconfig.json ./
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start", "--", "--hostname", "0.0.0.0"]
