const express = require("express");
const fs = require("fs");

const StatusOk = 200;
const app = express();

// Throws an error if the PORT environment variable is missing.
if (!process.env.PORT) {
    throw new Error("Please specify the port number for the HTTP server with the environment variable PORT.");
}

const port = process.env.PORT;

// Register a healthcheck-like route.
app.get("/", (req, res) => {
    res.send("Hello World!");
});

// Register a GET route for video streaming.
app.get("/video", async (req, res) => {
    const videoPath = "./videos/SampleVideo_1280x720_1mb.mp4";

    // Fetch information about the video file at that path.
    const stats = await fs.promises.stat(videoPath);

    res.writeHead(StatusOk, {
        "Content-Length": stats.size,
        "Content-Type": "video/mp4",
    });

    // Create a reader for the video, then pipe it to the response:
    // Open a readable stream from the video file, and pipe the stream to our HTTP response.
    fs.createReadStream(videoPath).pipe(res);
});

// Start the HTTP server.
app.listen(port, () => {
    // console.log(`Microservice listening on port ${port}, point your browser at http://localhost:${port}/video`);
    console.log(`Microservice online`);
});