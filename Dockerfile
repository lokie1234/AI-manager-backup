FROM node:24-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
# lib/sectionContent.ts loads typescript at runtime, so dev dependencies stay installed.
RUN npm ci --include=dev
COPY . .
RUN npm run build
ENV NODE_ENV=production STORAGE_DIR=/data/storage
EXPOSE 3000
CMD ["sh", "-c", "node scripts/migrate-db.mjs && exec npx next start -H 0.0.0.0 -p 3000"]
