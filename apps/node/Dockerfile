FROM node:22-bookworm-slim

WORKDIR /app

# Copiar primero los manifiestos permite reutilizar la capa de dependencias
# mientras package.json y package-lock.json no cambien.
COPY package*.json ./
RUN npm install

COPY tsconfig.json ./
COPY src ./src
COPY migrations ./migrations

EXPOSE 3000

CMD ["npm", "run", "dev"]
