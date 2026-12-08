const express = require("express");
const router = express.Router();

const irViewsBaseUrl = "http://10.0.0.5:164/";

function decodeHtml(value = "") {
    return value
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, "\"")
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
        .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
            String.fromCodePoint(parseInt(code, 16))
        );
}

function textFromHtml(value = "") {
    return decodeHtml(value.replace(/<[^>]*>/g, ""))
        .replace(/\s+/g, " ")
        .trim();
}

function getCellText(rowHtml, className) {
    const cell = rowHtml.match(
        new RegExp(`<td\\b[^>]*class="${className}"[^>]*>([\\s\\S]*?)<\\/td>`, "i")
    );
    return cell ? textFromHtml(cell[1]) : "";
}

router.get("/search/:uid", (req, res) => {
    const { uid } = req.params;
    if (!/^\d+$/.test(uid)) {
        return res.status(400).json({ success: false, message: "Valid UID is required" });
    }
    return res.send(`${irViewsBaseUrl}?search=${encodeURIComponent(uid)}`);
});

router.get("/files/:uid", async (req, res) => {
    const { uid } = req.params;
    if (!/^\d+$/.test(uid)) {
        return res.status(400).json({ success: false, message: "Valid UID is required" });
    }

    try {
        const response = await fetch(
            `${irViewsBaseUrl}?search=${encodeURIComponent(`${uid}`)}`
        );
        if (!response.ok) {
            return res.status(502).json({ message: "IR search service is unavailable" });
        }

        const html = await response.text();
        const files = [...html.matchAll(/<tr class="trdata\d+">([\s\S]*?)<\/tr>/gi)]
            .map(([, rowHtml]) => {
                const link = rowHtml.match(/<td\b[^>]*class="file"[^>]*>[\s\S]*?<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
                if (!link) return null;

                const resourcePath = decodeHtml(link[1]);
                const fileName = textFromHtml(link[2]);
                return {
                    name: fileName,
                    path: getCellText(rowHtml, "pathdata"),
                    size: getCellText(rowHtml, "sizedata"),
                    modified: getCellText(rowHtml, "modifieddata"),
                    extension: fileName.split(".").pop().toLowerCase(),
                    resourcePath,
                    fileUrl: `/irview/file?path=${encodeURIComponent(resourcePath)}`,
                };
            })
            .filter(Boolean);

        return res.json({ uid, searchTerm: `${uid}`, files });
    } catch (error) {
        console.error("IRviews search error:", error);
        return res.status(502).json({ message: "Could not fetch IRviews results" });
    }
});

router.get("/file", async (req, res) => {
    try {
        const resourcePath = String(req.query.path ?? "");
        const target = new URL(resourcePath, irViewsBaseUrl);
        if (target.origin !== new URL(irViewsBaseUrl).origin) {
            return res.status(400).json({ message: "Invalid IRviews file path" });
        }

        const response = await fetch(target);
        if (!response.ok) {
            return res.status(response.status).json({ message: "IRviews file could not be loaded" });
        }

        const bytes = Buffer.from(await response.arrayBuffer());
        res.setHeader(
            "Content-Type",
            response.headers.get("content-type") || "application/octet-stream"
        );
        res.setHeader("Content-Length", bytes.length);
        res.setHeader("Content-Disposition", "inline");
        return res.send(bytes);
    } catch (error) {
        console.error("IRviews file error:", error);
        return res.status(502).json({ message: "Could not load IRviews file" });
    }
});

module.exports = router;
