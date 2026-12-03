# Base images are pinned by digest so a build cannot silently pick up a new
# (or compromised) upstream image. The digest below matches the tag in the
# comment on 2026-12-03; refresh both together with:
#   docker buildx imagetools inspect node:22-alpine
#   docker buildx imagetools inspect nginx:1.27-alpine
FROM node@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10
COPY docker/security-headers.conf /etc/nginx/security-headers.conf
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80