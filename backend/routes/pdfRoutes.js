const express = require("express");
const { Readable } = require("node:stream");

const router = express.Router();
const PDF_BASE_URL = process.env.PDF_BASE_URL ||
    "http://10.0.0.5:8080/test/Access/Planos";

router.get("/:folder/:filename", async (req, res) => {
    const { folder, filename } = req.params;

    // Only proxy the expected article PDF names, never arbitrary URLs/paths.
    if (!/^\d{6}$/.test(folder) || !/^\d{6,}\.(PT|PC)\.pdf$/i.test(filename)) {
        return res.status(400).json({ error: "Invalid PDF path" });
    }

    try {
        const target = `${PDF_BASE_URL}/${folder}/${filename}`;
        const headers = {};
        if (req.headers.range) headers.Range = req.headers.range;

        const upstream = await fetch(target, { headers });
        if (!upstream.ok && upstream.status !== 206) {
            return res.sendStatus(upstream.status);
        }

        for (const header of [
            "accept-ranges",
            "content-length",
            "content-range",
            "content-type",
            "last-modified",
            "etag",
        ]) {
            const value = upstream.headers.get(header);
            if (value) res.setHeader(header, value);
        }

        res.status(upstream.status);
        if (!upstream.body) return res.end();
        Readable.fromWeb(upstream.body).on("error", () => {
            if (!res.headersSent) res.sendStatus(502);
            else res.destroy();
        }).pipe(res);
    } catch (error) {
        console.error("PDF proxy error:", error);
        if (!res.headersSent) res.sendStatus(502);
        else res.destroy();
    }
});

module.exports = router;