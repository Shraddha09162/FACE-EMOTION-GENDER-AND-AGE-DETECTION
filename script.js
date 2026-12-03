const video = document.getElementById("video");

let ages = [];
let genders = [];
let expressions = [];

let intervalId;
let stopTimeout;
let canvas;

/* LOAD MODELS */
Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri("models"),
    faceapi.nets.faceLandmark68Net.loadFromUri("models"),
    faceapi.nets.faceExpressionNet.loadFromUri("models"),
    faceapi.nets.ageGenderNet.loadFromUri("models"),
]).then(startWebcam);

/* START CAMERA */
function startWebcam() {
    navigator.mediaDevices.getUserMedia({ video: true })
        .then((stream) => {
            video.srcObject = stream;
        })
        .catch((err) => {
            console.log(err);
            alert("Camera access denied or not found");
        });
}

/* VIDEO EVENT */
video.addEventListener("play", () => {

    if (canvas) canvas.remove();

    canvas = faceapi.createCanvasFromMedia(video);

    document.querySelector(".video-box").append(canvas);

    const displaySize = {
        width: video.videoWidth,
        height: video.videoHeight
    };

    faceapi.matchDimensions(canvas, displaySize);

    startDetection();
});

/* START DETECTION */
function startDetection() {

    clearInterval(intervalId);
    clearTimeout(stopTimeout);

    ages = [];
    genders = [];
    expressions = [];

    intervalId = setInterval(runDetection, 400);

    stopTimeout = setTimeout(() => {
        clearInterval(intervalId);
        showFinalResult();
    }, 8000);
}

/* DETECTION LOOP */
async function runDetection() {

    const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({
            inputSize: 512,
            scoreThreshold: 0.5
        }))
        .withFaceLandmarks()
        .withFaceExpressions()
        .withAgeAndGender();

    const displaySize = {
        width: video.videoWidth,
        height: video.videoHeight
    };

    const resized = faceapi.resizeResults(detections, displaySize);

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    faceapi.draw.drawDetections(canvas, resized);

    resized.forEach(d => {

        ages.push(d.age);
        genders.push(d.gender);

        const expressionsData = d.expressions;

        const maxEmotion = Object.keys(expressionsData).reduce((a, b) =>
            expressionsData[a] > expressionsData[b] ? a : b
        );

        expressions.push(maxEmotion);
    });
}

/* FINAL RESULT */
function showFinalResult() {

    if (ages.length === 0) {
        alert("No face detected");
        return;
    }

    const avgAge = ages.reduce((a, b) => a + b, 0) / ages.length;

    const gender = mostCommon(genders);
    const emotion = mostCommon(expressions);

    document.getElementById("age").innerText = "Age: " + Math.round(avgAge);
    document.getElementById("gender").innerText = "Gender: " + gender;
    document.getElementById("emotion").innerText = "Emotion: " + emotion;

    /* ✅ SAVE TO MYSQL */
    saveHistoryToDB({
        age: Math.round(avgAge),
        gender: gender,
        emotion: emotion,
        time: new Date().toLocaleString()
    });
}

/* MOST COMMON VALUE */
function mostCommon(arr) {
    const count = {};
    arr.forEach(v => {
        count[v] = (count[v] || 0) + 1;
    });

    return Object.keys(count).reduce((a, b) =>
        count[a] > count[b] ? a : b
    );
}

/* ✅ MYSQL SAVE FUNCTION (FIXED) */
function saveHistoryToDB(data) {

    const user = JSON.parse(localStorage.getItem("registeredUser"));

    if (!user) {
        console.log("User not logged in");
        return;
    }

    fetch("http://localhost:5000/saveHistory", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            username: user.username,
            age: data.age,
            gender: data.gender,
            emotion: data.emotion,
            time: data.time
        })
    })
    .then(res => res.text())
    .then(res => console.log(res))
    .catch(err => console.log(err));
}

/* DETECT AGAIN */
function startAgain() {
    startDetection();

    document.getElementById("age").innerText = "Age: --";
    document.getElementById("gender").innerText = "Gender: --";
    document.getElementById("emotion").innerText = "Emotion: --";
}