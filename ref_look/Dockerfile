FROM canardconfit/puppeteer-docker:puppeteer-23.10.1-arm64
# Create app dir
USER root

COPY package.json /app/

WORKDIR /app 
RUN apt-get update && apt-get install -y chromium

RUN npm install

COPY . /app/
# Environment
ENV NODE_ENV=production
ENV PORT=4320

# Bug found in one of pupeteers github issues
ENV XDG_CONFIG_HOME=/tmp/.chromium
ENV XDG_CACHE_HOME=/tmp/.chromium

# Expose the API port
EXPOSE 4320

RUN npx puppeteer browsers install chrome

# Start the API with ts-node
# (requires ts-node & typescript in dependencies or devDependencies)

# maybe /app/api.ts?
CMD ["npx", "ts-node", "api.ts"]

