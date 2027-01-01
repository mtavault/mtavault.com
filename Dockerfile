FROM oven/bun:1.5-alpine AS base
WORKDIR /usr/src/app

FROM base AS build
COPY package.json bun.lock bunfig.toml ./
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile --ignore-scripts
COPY . ./
RUN bun run build

FROM base
# tini passes on the signal to stop, otherwise every restart waits for 10 seconds
RUN apk add --no-cache tini

# Contains everything it needs. The token in bunfig.toml stays out of this image.
COPY --from=build /usr/src/app/.output ./.output

ENV NODE_ENV=production
ARG PORT=3000
ENV PORT=$PORT
EXPOSE $PORT

# Different for every commit, so they come last and the steps above stay cached
ARG GIT_COMMIT
ARG GIT_BRANCH
ARG GIT_DATE
ENV NUXT_PUBLIC_GIT_COMMIT=$GIT_COMMIT
ENV NUXT_PUBLIC_GIT_BRANCH=$GIT_BRANCH
ENV NUXT_PUBLIC_GIT_DATE=$GIT_DATE

USER bun
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["bun", ".output/server/index.mjs"]
