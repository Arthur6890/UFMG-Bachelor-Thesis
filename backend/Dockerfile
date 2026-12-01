# Imagem da API: compila em um estágio, roda em outro só com dependências de produção.

FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

FROM node:26-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/dist ./dist
# Migrações versionadas: o serviço migrate do compose roda dist/db/migrate.js com esta mesma imagem.
COPY drizzle ./drizzle
# Usuário sem privilégio que já vem na imagem do Node: um invasor na API não vira root no container.
USER node
EXPOSE 3001
# Qualquer resposta HTTP (até 401 sem a chave) prova que a API está de pé.
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
	CMD node -e "fetch('http://127.0.0.1:3001/').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]
