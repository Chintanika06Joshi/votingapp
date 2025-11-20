// server.js
import express from "express";
import multer from "multer";
import axios from "axios";
import FormData from "form-data";
import cors from "cors";
import fs from "fs";

const app = express();
app.use(cors());
app.use(express.json());

// 🧩 Set up file handling (temp storage)
const upload = multer({ dest: "uploads/" });

// ⚙️ Your Pinata JWT (KEEP SECRET)
const PINATA_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiI2NmI2Mzc5ZS03ZWI3LTQwMjctYjMwYy05YTg4YWYzNDUxMDQiLCJlbWFpbCI6ImNoaW50YW5pa2Euam9zaGlAZ21haWwuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsInBpbl9wb2xpY3kiOnsicmVnaW9ucyI6W3siZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiRlJBMSJ9LHsiZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiTllDMSJ9XSwidmVyc2lvbiI6MX0sIm1mYV9lbmFibGVkIjpmYWxzZSwic3RhdHVzIjoiQUNUSVZFIn0sImF1dGhlbnRpY2F0aW9uVHlwZSI6InNjb3BlZEtleSIsInNjb3BlZEtleUtleSI6ImI1ODAwMTI1MzJkMTUzNGZlNzk3Iiwic2NvcGVkS2V5U2VjcmV0IjoiOWQ1YmUyOWU2NDJiMmI0Y2U1NTFmOWViMzc2NWMwMTdiZGIzMDg1NjY4ODJjNDAxYWIxMjNlNzE5ZTU0ZTI3OCIsImV4cCI6MTc5NDU1OTMyOH0.bdYPeXU2tzDqqogswIuZNG5R4Ec6xBRDhyIz-B2vyX0";

// 📤 Upload route
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const filePath = req.file.path;
    const data = new FormData();
    data.append("file", fs.createReadStream(filePath));

    const result = await axios.post(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      data,
      {
        headers: {
          Authorization: `Bearer ${PINATA_JWT}`,
          ...data.getHeaders(),
        },
      }
    );

    // delete temp file
    fs.unlinkSync(filePath);

    res.json({ IpfsHash: result.data.IpfsHash });
  } catch (err) {
    console.error("Upload failed:", err.response?.data || err);
    res.status(500).json({ error: "Upload failed" });
  }
});

// ✅ Start server
app.listen(3000, () => console.log("Pinata upload server running on port 3000"));
