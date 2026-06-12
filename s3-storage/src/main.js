const express = require("express");
const s3client = require("@aws-sdk/client-s3");
const pipeline = require("stream/promises");
const authenticator = require("@aws-sdk/credential-providers");

const StatusOK = 200;
const app = express();

// Throws an error if the any required environment variables are missing.
if (!process.env.PORT) {
    throw new Error("Please specify the port number for the HTTP server with the environment variable PORT.");
}

if (!process.env.S3_BUCKET_NAME) {
    throw new Error("Please specify the name of the S3 bucket containing the stored video files with the environment variable S3_BUCKET_NAME.");
}

if (!process.env.AWS_PROFILE) {
    throw new Error("Please specify the AWS profile to use for authenticating with AWS with the environment variable AWS_PROFILE.");
}

if (!process.env.AWS_REGION) {
    throw new Error("Please specify the AWS region containing the S3 bucket using the environment variable AWS_REGION.");
}

// Extracts environment variables to globals for convenience.
const PORT = process.env.PORT;
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME; // should be: bootstrapping-microservices-video-storage-001-tb
const AWS_PROFILE = process.env.AWS_PROFILE; // profile should be: bootstrapping-microservices-terraform-user
const AWS_REGION = process.env.AWS_REGION; // should be: ap-southeast-2


const s3 = new s3client.S3Client({
    region: AWS_REGION,
    credentials: authenticator.fromIni({ profile: AWS_PROFILE })
})

app.get("/video", async (req, res) => {
    const videoPath = req.query.path;

    const command = new s3client.GetObjectCommand({
        Bucket: S3_BUCKET_NAME,
        Key: "videos/" + videoPath,
    });

    console.log({ "video file key for S3": "videos/" + videoPath })

    const response = await s3.send(command);


    res.writeHead(200, {
        "Content-Length": response.ContentLength,
        "Content-Type": "video/mp4",
    });

    response.Body.pipe(res);
});

// Start the HTTP server.
app.listen(PORT, () => {
    // console.log(`Microservice listening on port ${port}, point your browser at http://localhost:${port}/video`);
    console.log(`Microservice online`);
    console.log({ PORT, S3_BUCKET_NAME, AWS_PROFILE, AWS_REGION });
});