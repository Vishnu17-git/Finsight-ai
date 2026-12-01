FROM node:22-alpine

WORKDIR /app

RUN chown -R node:node /app
USER node

COPY --chown=node:node package*.json ./
RUN npm ci --ignore-scripts

COPY --chown=node:node tsconfig.json ./
COPY --chown=node:node src ./src

EXPOSE 4000

CMD ["npm", "run", "dev"]
