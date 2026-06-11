FROM node:26-alpine

# Set our current working directory
WORKDIR /usr/src/app

# Copy package.json and package-lock.json into the working dir
COPY package*.json ./

# Clean Install only production dependencies
RUN npm ci --omit=dev

# Then copy all of our source code
COPY ./src ./src
# And copy the video data
COPY ./videos ./videos

# Run the server
CMD [ "npm", "start" ]