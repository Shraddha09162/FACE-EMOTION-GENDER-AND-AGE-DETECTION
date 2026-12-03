const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

/* ================= DATABASE ================= */

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "shraddha123",
    database: "faceai"
});

db.connect((err) => {

    if (err) {
        console.log("❌ DB Connection Error:", err);
    } else {
        console.log("✅ MySQL Connected");
    }

});

/* ================= REGISTER ================= */

app.post("/register", (req, res) => {

    const { fullname, email, username, password } = req.body;

    console.log("REGISTER:", req.body);

    if (!fullname || !email || !username || !password) {
        return res.status(400).send("Please fill all fields");
    }

    const sql = `
        INSERT INTO users (fullname, email, username, password)
        VALUES (?, ?, ?, ?)
    `;

    db.query(sql, [fullname, email, username, password], (err) => {

        if (err) {

            console.log("REGISTER ERROR:", err);

            // username duplicate
            if (err.code === "ER_DUP_ENTRY") {
                return res.status(400).send("Username already exists");
            }

            return res.status(500).send("Registration Failed");
        }

        res.send("User Registered Successfully");

    });

});

/* ================= LOGIN ================= */

app.post("/login", (req, res) => {

    const { username, password } = req.body;

    console.log("LOGIN:", req.body);

    const sql = `
        SELECT * FROM users
        WHERE username=? AND password=?
    `;

    db.query(sql, [username, password], (err, result) => {

        if (err) {
            console.log("LOGIN ERROR:", err);
            return res.status(500).send("Server Error");
        }

        if (result.length > 0) {

            res.json({
                id: result[0].id,
                fullname: result[0].fullname,
                username: result[0].username
            });

        } else {

            res.status(401).send("Invalid Username or Password");

        }

    });

});

/* ================= SAVE FEEDBACK ================= */

app.post("/saveFeedback", (req, res) => {

    const { user_id, message, rating } = req.body;

    console.log("FEEDBACK:", req.body);

    if (!user_id || !message) {
        return res.status(400).send("user_id and message required");
    }

    const sql = `
        INSERT INTO feedback (user_id, message, rating)
        VALUES (?, ?, ?)
    `;

    db.query(sql, [user_id, message, rating || 5], (err) => {

        if (err) {
            console.log("FEEDBACK ERROR:", err);
            return res.status(500).send("Error saving feedback");
        }

        res.send("Feedback Saved Successfully");

    });

});

/* ================= GET FEEDBACK ================= */

app.get("/getFeedback", (req, res) => {

    const sql = `
        SELECT 
            feedback.id,
            feedback.message,
            feedback.rating,
            feedback.created_at,
            users.username
        FROM feedback
        LEFT JOIN users
        ON feedback.user_id = users.id
        ORDER BY feedback.id DESC
    `;

    db.query(sql, (err, result) => {

        if (err) {
            console.log("GET FEEDBACK ERROR:", err);
            return res.status(500).send("Error loading feedback");
        }

        res.json(result);

    });

});

/* ================= SAVE HISTORY ================= */

app.post("/saveHistory", (req, res) => {

    const { user_id, age, gender, emotion } = req.body;

    console.log("HISTORY:", req.body);

    if (!user_id) {
        return res.status(400).send("user_id required");
    }

    const sql = `
        INSERT INTO history (user_id, age, gender, emotion)
        VALUES (?, ?, ?, ?)
    `;

    db.query(sql, [user_id, age, gender, emotion], (err) => {

        if (err) {
            console.log("HISTORY ERROR:", err);
            return res.status(500).send("Error saving history");
        }

        res.send("History Saved");

    });

});

/* ================= GET HISTORY ================= */

app.get("/getHistory", (req, res) => {

    const sql = `
        SELECT 
            history.*,
            users.username
        FROM history
        LEFT JOIN users
        ON history.user_id = users.id
        ORDER BY history.id DESC
    `;

    db.query(sql, (err, result) => {

        if (err) {
            console.log("GET HISTORY ERROR:", err);
            return res.status(500).send("Error loading history");
        }

        res.json(result);

    });

});

/* ================= SERVER ================= */

app.listen(5000, () => {
    console.log("🚀 Server running on http://localhost:5000");
});