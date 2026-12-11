const express = require("express");
const { query } = require("../sql");
const { getTotalAmount } = require("../utils/getTotalAmount");

const router = express.Router();

const ORDER_COLUMNS = `
    o.[NumOrd],
    o.[ID],
    o.[ArtOrd],
    p.[WorlesPo] AS [WorlesPO],
    o.[PinOrd],
    p.[PedPed],
    o.[PlaOrd],
    o.[RefCorte],
    o.[MarPie],
    o.[Observaciones],
    p.[FecPed],
    o.[EntOrd],
    o.[LanOrd],
    o.[FinOrd],
    o.[PieOrd],
    o.[EntCli],
    o.[DtoOrd],
    o.[PreOrd],
    o.[Datos],
    o.[Location],
    d.[Código] AS [Divisa]
`;

const ORDER_FROM = `
    FROM (
      (
        [Ordenes de fabricación] AS o
        LEFT JOIN [Pedidos de clientes] AS p
          ON o.[PinOrd] = p.[NumPed]
      )
      LEFT JOIN [Clientes] AS c
        ON LEFT(CStr(o.[ArtOrd]), 6) = c.[CodCli]
    )
    LEFT JOIN [Divisas] AS d
      ON c.[Divisa] = d.[Código]
`;

const SEARCH_FIELDS = {
    article: { expression: "o.[ArtOrd]", numeric: false },
    worlesPo: { expression: "p.[WorlesPo]", numeric: false },
    ptNumber: { expression: "o.[PinOrd]", numeric: true },
    custReference: { expression: "p.[PedPed]", numeric: false },
    custDrawing: { expression: "o.[PlaOrd]", numeric: false },
    orderId: { expression: "o.[NumOrd]", numeric: true },
};

const SUGGESTION_FIELDS = {
    article: "o.[ArtOrd]",
    worlesPo: "p.[WorlesPo]",
    ptNumber: "o.[PinOrd]",
    custReference: "p.[PedPed]",
    custDrawing: "o.[PlaOrd]",
};

function likeContains(value) {
    return { type: "likeContains", value };
}

function likePrefix(value) {
    return { type: "likePrefix", value };
}

function isIntegerString(value) {
    return /^\d+$/.test(value);
}

function attachOrderExtras(order) {
    const artOrd = String(order.ArtOrd || "").trim();
    const quantity = Number(order.EntCli);
    const price = Number(order.PreOrd);
    const discount = Number(order.DtoOrd);

    order.PendingOrder = Math.max(
        0,
        Number(order.PieOrd || 0) - Number(order.EntCli || 0)
    );
    order.Puntos =
        Number.isFinite(quantity) &&
        Number.isFinite(price) &&
        Number.isFinite(discount)
            ? Math.round(
                  (getTotalAmount(quantity, price, discount, order.Divisa) +
                      Number.EPSILON) *
                      100
              ) / 100
            : null;

    // if(order.PendingOrder < 0){
    //     return 0;
    // }

    if (order.WorlesPO === undefined && order.WorlesPo !== undefined) {
        order.WorlesPO = order.WorlesPo;
    }

    if (/^\d{6,}$/.test(artOrd)) {
        const articleFolder = artOrd.substring(0, 6);

        order.pdfBaseUrl =
            `http://10.0.0.5:8080/test/Access/Planos/${articleFolder}/${artOrd}`;
        console.log(order.pdfBaseUrl);
    } else {
        order.pdfBaseUrl = "";
    }

    return order;
}

// Print all UIDs (NumOrd) linked with the searched UID's PT Number (PinOrd)
async function printUIDsByPTNumber(ptNumber) {
    try {
        if (ptNumber === null || ptNumber === undefined) return;

        const rows = await query(
            `
                SELECT DISTINCT o.[NumOrd]
                FROM [Ordenes de fabricación] AS o
                WHERE o.[PinOrd] = ?
                ORDER BY o.[NumOrd] DESC
            `,
            [ptNumber]
        );

        
    } catch (error) {
        console.error("Error fetching UIDs by PT Number:", error);
    }
}

function fieldValue(row, key) {
    if (key === "WorlesPO") {
        return row.WorlesPO ?? row.WorlesPo;
    }

    return row[key];
}

function scoreRow(row, term) {
    const needle = term.trim().toLowerCase();

    const candidates = {
        ArtOrd: fieldValue(row, "ArtOrd"),
        WorlesPO: fieldValue(row, "WorlesPO"),
        PinOrd: row.PinOrd,
        PedPed: row.PedPed,
        PlaOrd: row.PlaOrd,
        NumOrd: row.NumOrd,
    };

    let score = 0;
    const matchedFields = [];

    for (const [name, raw] of Object.entries(candidates)) {
        const value = String(raw ?? "").trim().toLowerCase();

        if (!value) continue;

        if (value === needle) {
            score += 100;
            matchedFields.push(name);
        } else if (value.startsWith(needle)) {
            score += 60;
            matchedFields.push(name);
        } else if (value.includes(needle)) {
            score += 20;
            matchedFields.push(name);
        }
    }

    return { score, matchedFields };
}

function mergeRanked(rows, term) {
    const byNumOrd = new Map();

    for (const row of rows) {
        if (row?.NumOrd == null) continue;

        if (!byNumOrd.has(row.NumOrd)) {
            byNumOrd.set(row.NumOrd, row);
        }
    }

    return [...byNumOrd.values()]
        .map((row) => {
            const ranked = scoreRow(row, term);

            return {
                ...row,
                score: ranked.score,
                matchedFields: ranked.matchedFields,
            };
        })
        .filter((row) => row.score > 0)
        .sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }

            return Number(b.NumOrd) - Number(a.NumOrd);
        });
}

function buildSelect(top) {
    return `SELECT TOP ${top} ${ORDER_COLUMNS} ${ORDER_FROM}`;
}

function normalizeFilters(source) {
    const filters = {};

    for (const key of Object.keys(SEARCH_FIELDS)) {
        const value = String(source[key] ?? "").trim();

        if (value) {
            filters[key] = value;
        }
    }

    return filters;
}

function addFieldPredicate(field, term, mode, where, params) {
    const config = SEARCH_FIELDS[field];

    if (mode === "exact") {
        if (config.numeric && isIntegerString(term)) {
            where.push(`${config.expression} = ?`);
            params.push(Number(term));
            return;
        }

        where.push(`${config.expression} = ?`);
        params.push(term);
        return;
    }

    const likeValue =
        mode === "prefix" ? likePrefix(term) : likeContains(term);

    if (config.numeric) {
        where.push(`CStr(${config.expression}) LIKE ?`);
        params.push(likeValue);
        return;
    }

    where.push(`${config.expression} LIKE ?`);
    params.push(likeValue);
}

async function findTopOrder(filters) {
    const entries = Object.entries(filters);

    if (entries.length === 0) return null;

    for (const mode of ["exact", "prefix", "contains"]) {
        const where = [];
        const params = [];

        for (const [field, term] of entries) {
            addFieldPredicate(field, term, mode, where, params);
        }

        const rows = await query(
            `
                ${buildSelect(1)}
                WHERE ${where.join(" AND ")}
                ORDER BY o.[NumOrd] DESC
            `,
            params
        );

        if (rows?.length) {
            return attachOrderExtras(rows[0]);
        }
    }

    return null;
}

async function searchByField(field, term) {
    const config = SEARCH_FIELDS[field];

    if (!config || !term) return [];

    // AI Search searches ONLY NumOrd.
    // It does not search ID, Article No, PT Number, or other columns.
    if (field === "orderId") {
        const numeric = isIntegerString(term);
        const where = numeric
            ? "o.[NumOrd] = ?"
            : "CStr(o.[NumOrd]) LIKE ?";

        const params = [
            numeric ? Number(term) : likeContains(term),
        ];

        if (numeric) {
            // Exact NumOrd match is fast and unambiguous.
            const exactRows = await query(
                `
                    ${buildSelect(1)}
                    WHERE ${where}
                `,
                params
            );

            if (exactRows?.length) return exactRows;

            // If no exact match, allow partial NumOrd matching.
            return query(
                `
                    ${buildSelect(50)}
                    WHERE CStr(o.[NumOrd]) LIKE ?
                    ORDER BY o.[NumOrd] DESC
                `,
                [likeContains(term)]
            );
        }

        return query(
            `
                ${buildSelect(50)}
                WHERE ${where}
                ORDER BY o.[NumOrd] DESC
            `,
            params
        );
    }

    const params = [likeContains(term)];
    let where = `${config.expression} LIKE ?`;

    if (config.numeric && isIntegerString(term)) {
        const numericValue = Number(term);

        where = `(
            ${config.expression} = ?
            OR CStr(${config.expression}) LIKE ?
        )`;

        params.splice(
            0,
            params.length,
            numericValue,
            likeContains(term)
        );
    }

    return query(
        `
            ${buildSelect(50)}
            WHERE ${where}
            ORDER BY o.[NumOrd] DESC
        `,
        params
    );
}

// Autocomplete: return at most 10 values, not complete order records.
router.get("/orders/suggestions", async (req, res) => {
    try {
        const field = String(req.query.field || "").trim();
        const term = String(req.query.q || "").trim();

        const expression = SUGGESTION_FIELDS[field];

        if (!expression) {
            return res.status(400).json({
                message: "Invalid suggestion field",
            });
        }

        if (!term) {
            return res.json([]);
        }

        const isNumericField = field === "ptNumber";
        const searchExpression = isNumericField
            ? `CStr(${expression})`
            : expression;

        const rows = await query(
            `
                SELECT DISTINCT TOP 10
                    ${searchExpression} AS [value]
                ${ORDER_FROM}
                WHERE ${searchExpression} LIKE ?
                ORDER BY ${searchExpression}
            `,
            [likePrefix(term)]
        );

        return res.json(
            (rows || [])
                .map((row) => row.value)
                .filter((value) => value != null)
        );
    } catch (error) {
        console.error("Suggestion search error:", error);

        return res.status(500).json({
            message: "Failed to load suggestions",
        });
    }
});

router.get("/orders/search", async (req, res) => {
    try {
        const field = String(req.query.field || "").trim();
        const term = String(req.query.q || "").trim();
        const filters = normalizeFilters(req.query);

        const wantSingle =
            req.query.single === "1" ||
            req.query.single === "true" ||
            Object.keys(filters).length > 0;

        if (wantSingle && (Object.keys(filters).length > 0 || term)) {
            let order = null;
            let searchedByNumOrd = false;

            if (Object.keys(filters).length > 0) {
                order = await findTopOrder(filters);

                // Check whether NumOrd was included in the search filters.
                searchedByNumOrd = Boolean(filters.orderId);
            } else if (term) {
                const searchField = field === "ai" ? "orderId" : field;

                if (!SEARCH_FIELDS[searchField]) {
                    return res.status(400).json({
                        message: "Invalid search field",
                    });
                }

                searchedByNumOrd = searchField === "orderId";

                const rows = await searchByField(searchField, term);
                const matches = mergeRanked(rows, term);

                if (matches.length > 0) {
                    order = attachOrderExtras(matches[0]);
                }
            }

            if (!order) {
                return res.status(404).json({
                    message: "Order not found",
                });
            }

            // Print all UIDs belonging to the searched UID's PT Number.
            if (searchedByNumOrd) {
                await printUIDsByPTNumber(order.PinOrd);
            }

            return res.json(order);
        }

        if (!term) {
            return res.status(400).json({
                message: "Search value is required",
            });
        }

        const searchField = field || "ai";
        const actualField = searchField === "ai" ? "orderId" : searchField;

        if (!SEARCH_FIELDS[actualField]) {
            return res.status(400).json({
                message: "Invalid search field",
            });
        }

        const rows = await searchByField(actualField, term);
        const matches = mergeRanked(rows, term).slice(0, 50);

        // Print related UIDs for every matching NumOrd search result.
        if (actualField === "orderId") {
            const printedPTNumbers = new Set();

            for (const order of matches) {
                const ptNumber = order.PinOrd;

                if (
                    ptNumber !== null &&
                    ptNumber !== undefined &&
                    !printedPTNumbers.has(String(ptNumber))
                ) {
                    printedPTNumbers.add(String(ptNumber));
                    await printUIDsByPTNumber(ptNumber);
                }
            }
        }

        return res.json({
            field: searchField,
            query: term,
            count: matches.length,
            matches,
        });
    } catch (error) {
        console.error("Search error:", error);

        return res.status(500).json({
            message: "Failed to search orders",
            error: error.message,
        });
    }
});

// Return every UID sharing the selected order's PT number.
router.get("/orders/related", async (req, res) => {
    try {
        const ptNumber = String(req.query.ptNumber ?? "").trim();
        if (!ptNumber) {
            return res.status(400).json({ message: "PT Number is required" });
        }

        const rows = await query(
            `
                SELECT DISTINCT o.[NumOrd], o.[Location]
                FROM [Ordenes de fabricación] AS o
                WHERE o.[PinOrd] = ?
                ORDER BY o.[NumOrd] ASC
            `,
            [/^\d+$/.test(ptNumber) ? Number(ptNumber) : ptNumber]
        );

        return res.json(rows || []);
    } catch (error) {
        console.error("Related UID lookup error:", error);
        return res.status(500).json({ message: "Failed to fetch related UIDs" });
    }
});

router.get("/orders/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id)) {
            return res.status(400).json({
                message: "Order ID must be a number",
            });
        }

        const result = await query(
            `
                ${buildSelect(1)}
                WHERE o.[NumOrd] = ?
                   OR o.[ID] = ?
            `,
            [id, id]
        );

        if (!result?.length) {
            return res.status(404).json({
                message: "Order not found",
            });
        }

        // Print all UIDs belonging to the returned order's PT Number.
        await printUIDsByPTNumber(result[0].PinOrd);

        return res.json(attachOrderExtras(result[0]));
    } catch (error) {
        console.error("Database error:", error);

        return res.status(500).json({
            message: "Failed to fetch data",
            error: error.message,
        });
    }
});

module.exports = router;
