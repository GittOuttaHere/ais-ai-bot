# Fast, small Node image
FROM node:20-alpine

# Create app dir
WORKDIR /usr/src/app

# Install deps first (better caching)
COPY package*.json ./
RUN npm ci --omit=dev

# Copy source
COPY . .

# Environment
ENV NODE_ENV=production
ENV PORT=3000

# Cloud Run will route to this port
EXPOSE 3000

# Start the server
CMD ["node", "index.js"]
