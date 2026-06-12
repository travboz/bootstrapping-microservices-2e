const express = require("express");
const http = require("http");
const mongodb = require("mongodb");

const StatusOK = 200;
const StatusNotFound = 404;
const HttpMethodGet = "GET";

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

if (!process.env.DB_HOST) {
    throw new Error("Please specify the database host for the db service in variable DB_HOST.");
}

if (!process.env.DB_NAME) {
    throw new Error("Please specify the database name for the db service in variable DB_NAME.");
}

// Extracts environment variables to globals for convenience.
const PORT = process.env.PORT;
const VIDEO_STORAGE_HOST = process.env.VIDEO_STORAGE_HOST;
const VIDEO_STORAGE_PORT = parseInt(process.env.VIDEO_STORAGE_PORT);
const DB_HOST = process.env.DB_HOST;
const DB_NAME = process.env.DB_NAME;

// seedDatabase seeds the database with initial video documents.
async function seedDatabase(db) {
    if (!db) {
        throw new Error('Database instance is required');
    }

    try {
        const videosCollection = db.collection("videos");

        // Check if already seeded
        const existingCount = await videosCollection.countDocuments();
        if (existingCount > 0) {
            console.log(`✓ Database already seeded (${existingCount} video(s) found)`);
            return;
        }

        // Create a document to insert
        const seedDoc = {
            _id: new mongodb.ObjectId("5d9e690ad76fe06a3d7ae416"),
            videoPath: "SampleVideo_1280x720_1mb.mp4",
            createdAt: new Date(),
        }


        const result = await videosCollection.insertOne(seedDoc);

        console.log(`Database seeded with document with the _id: ${result.insertedId}`);
    } catch (err) {
        console.error('Failed to seed database:', err.message);
        throw err;
    }
}

async function main() {
    const client = await mongodb.MongoClient.connect(DB_HOST);
    const db = client.db(DB_NAME);

    // Seed database on startup
    await seedDatabase(db);

    const videosCollection = db.collection("videos");

    const app = express();

    // Register a healthcheck-like route.
    app.get("/", (req, res) => {
        res.send("Hello World!");
    });


    // Dynamic using S3 storage
    // Register a GET route for video streaming.
    app.get("/video", async (req, res) => {
        const videoId = new mongodb.ObjectId(req.query.id); // Specify the id using a query parameter 'id'.
        const videoRecord = await videosCollection.findOne({ _id: videoId });

        if (!videoRecord) {
            res.sendStatus(StatusNotFound);
            return;
        }

        const forwardRequest = http.request( // Forward the request to the s3 storage microservice.
            {
                host: VIDEO_STORAGE_HOST, // Host we're forwarding to
                port: VIDEO_STORAGE_PORT, // Port we're forwarding to
                path: `/video?path=${videoRecord.videoPath}`, // Map the video's id to the video's location
                method: HttpMethodGet,
                headers: req.headers
            },
            forwardResponse => {
                res.writeHead(forwardResponse.statusCode, forwardResponse.headers);
                forwardResponse.pipe(res);
            }
        );

        req.pipe(forwardRequest);
    });

    // Start the HTTP server.
    app.listen(PORT, () => {
        // console.log(`Microservice listening on port ${port}, point your browser at http://localhost:${port}/video`);
        console.log(`Microservice online`);
        console.log({ PORT, VIDEO_STORAGE_HOST, VIDEO_STORAGE_PORT });
        console.log(`Forwarding video requests to ${VIDEO_STORAGE_HOST}:${VIDEO_STORAGE_PORT}.`);
    });

}

main()
    .catch(err => {
        console.error("Microservice failed to start.");
        console.error(err && err.stack || err);
    });