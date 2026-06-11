const express = require("express");
const http = require("http");

const StatusOk = 200;
const HttpMethodGet = "GET";
const app = express();

// Throws an error if the PORT environment variable is missing.
if (!process.env.PORT) {
    throw new Error("Please specify the port number for the HTTP server with the environment variable PORT.");
}

if (!process.env.VIDEO_STORAGE_HOST) {
    throw new Error("Please specify the host name for the video storage microservice in variable VIDEO_STORAGE_HOST.");
}

if (!process.env.VIDEO_STORAGE_PORT) {
    throw new Error("Please specify the port number for the video storage microservice in variable VIDEO_STORAGE_PORT.");
}

// Extracts environment variables to globals for convenience.
const PORT = process.env.PORT;
const VIDEO_STORAGE_HOST = process.env.VIDEO_STORAGE_HOST;
const VIDEO_STORAGE_PORT = parseInt(process.env.VIDEO_STORAGE_PORT);

console.log(`Forwarding video requests to ${VIDEO_STORAGE_HOST}:${VIDEO_STORAGE_PORT}.`);

// Register a healthcheck-like route.
app.get("/", (req, res) => {
    res.send("Hello World!");
});

// Original GET route for streaming from local machine dir '/videos'
// // Register a GET route for video streaming.
// app.get("/video", async (req, res) => {
//     const videoPath = "./videos/SampleVideo_1280x720_1mb.mp4";

//     // Fetch information about the video file at that path.
//     const stats = await fs.promises.stat(videoPath);

//     res.writeHead(StatusOk, {
//         "Content-Length": stats.size,
//         "Content-Type": "video/mp4",
//     });

//     // Create a reader for the video, then pipe it to the response:
//     // Open a readable stream from the video file, and pipe the stream to our HTTP response.
//     fs.createReadStream(videoPath).pipe(res);
// });

// Dynamic using S3 storage
// Register a GET route for video streaming.
app.get("/video", (req, res) => {
    const forwardRequest = http.Request( // Forward the request to the video storage microservice.
        {
            host: VIDEO_STORAGE_HOST,
            port: VIDEO_STORAGE_PORT,
            path: '/video?path=SampleVideo_1280x720_1mb.mp4', // Video path is hard-coded for the moment.
            method: HttpMethodGet,
            headers: req.headers
        },

        forwardResponse => {
            res.writeHeader(forwardResponse.statusCode, forwardResponse.headers);
            forwardResponse.pipe(res);
        }
    );

    req.pipe(forwardRequest);
});

// Start the HTTP server.
app.listen(PORT, () => {
    // console.log(`Microservice listening on port ${port}, point your browser at http://localhost:${port}/video`);
    console.log(`Microservice online`);
});