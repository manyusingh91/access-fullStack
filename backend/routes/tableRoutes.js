const express = require("express");
const { query } = require("../sql");

const router = express.Router();

function cleanText(value) {
    if (value === null || value === undefined) return null;
    const text = String(value).trim();
    return text === "" ? null : text;
}

function roundNumber(value, digits) {
    const number = Number(value);
    if (!Number.isFinite(number)) return null;
    const factor = 10 ** digits;
    return Math.round(number * factor) / factor;
}

const fetchWeightOfSteel = (od, id, len) => {
    const outer = Number(od);
    const inner = Number(id) || 0;
    const length = Number(len);

    if (!Number.isFinite(outer) || !Number.isFinite(length) || outer <= 0 || length <= 0) {
        return 0;
    }

    const weight =
        Math.PI *
        (Math.pow(outer / 2000, 2) - Math.pow(inner / 2000, 2)) *
        (length / 1000) *
        7850;

    return weight > 0 ? Number(weight.toFixed(2)) : 0;
};

const fetchWeightOfCarbide = (od, id, len) => {
    const outer = Number(od);
    const inner = Number(id) || 0;
    const length = Number(len);

    if (!Number.isFinite(outer) || !Number.isFinite(length) || outer <= 0 || length <= 0) {
        return 0;
    }

    const weight =
        Math.PI *
        (Math.pow(outer / 2000, 2) - Math.pow(inner / 2000, 2)) *
        (length / 1000) *
        15630;

    return weight > 0 ? Number(weight.toFixed(2)) : 0;
};

router.get("/invoice/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid UID",
            });
        }

        const orders = await query(
            `
                SELECT TOP 1
                    o.[NumOrd],
                    o.[ArtOrd],
                    o.[InvoiceDetails]
                FROM [Ordenes de fabricación] AS o
                WHERE o.[NumOrd] = ?
            `,
            [id]
        );

        if (!orders?.length) {
            return res.status(404).json({
                message: "Invoice not found",
            });
        }

        const order = orders[0];
        const articleCode = cleanText(order.ArtOrd);

        const [pieces, externalRows, carbideOrderRows, internalRows, trackingRows] =
            await Promise.all([
                articleCode
                    ? query(
                          `
                            SELECT
                                [CodPie],
                                [CtdPie],
                                [NomPie],
                                [MatPie],
                                [CalPie],
                                [DurPie],
                                [DiaExt],
                                [Longit],
                                [DiaInt],
                                [ModPie]
                            FROM [Artículos de clientes (piezas)]
                            WHERE [CodArt] = ?
                            ORDER BY [CodPie] ASC
                          `,
                          [articleCode]
                      )
                    : Promise.resolve([]),
                query(
                    `
                        SELECT
                            [NumFas],
                            [CodPie],
                            [CanPie],
                            [OrderDate],
                            [FecAlbExt],
                            [CodProExt],
                            [PrePieExt],
                            [NumAlbExt]
                        FROM [Ordenes de fabricación (historia/exterior)]
                        WHERE [NumOrd] = ?
                        ORDER BY [NumFas]
                    `,
                    [id]
                ),
                query(
                    `
                        SELECT
                            carbide.[UID],
                            carbide.[ELEMENT],
                            carbide.[GRADE],
                            carbide.[OD],
                            carbide.[LENGTH],
                            carbide.[ID],
                            carbide.[QTY]
                        FROM [Ordenes de fabricación] AS orders
                        INNER JOIN [CarbideOrderHistory] AS carbide
                            ON orders.[NumOrd] = carbide.[UID]
                        WHERE orders.[NumOrd] = ?
                    `,
                    [id]
                ),
                query(
                    `
                        SELECT
                            t.[NumFas],
                            t.[HorIni],
                            t.[HorFin],
                            t.[CodPer],
                            p.[NomPer] AS [OperatorName],
                            t.[CanPie],
                            t.[Piece],
                            m.[TipMaq]
                        FROM (
                            (
                                [Ordenes de fabricación (historia/taller)] AS t
                                LEFT JOIN [Máquinas] AS m
                                    ON t.[CodMaq] = m.[CodMaq]
                            )
                            LEFT JOIN [Personal] AS p
                                ON t.[CodPer] = p.[CodPer]
                        )
                        WHERE t.[NumOrd] = ?
                        ORDER BY t.[HorIni] DESC
                    `,
                    [id]
                ),
                query(
                    `
                        SELECT
                            [UID],
                            [Section] AS [SectionName],
                            [RecordDate],
                            [DeviceName]
                        FROM [SectionUID]
                        WHERE [UUID] = ?
                        ORDER BY [RecordDate] DESC
                    `,
                    [id]
                ),
            ]);

        const articles = (pieces || []).map((piece) => {
            const elementCode = cleanText(piece.CodPie) || "";
            const singleWeight = elementCode.toLowerCase().startsWith("b")
                ? fetchWeightOfCarbide(piece.DiaExt, piece.DiaInt, piece.Longit)
                : fetchWeightOfSteel(piece.DiaExt, piece.DiaInt, piece.Longit);

            return {
                element: cleanText(piece.CodPie),
                description: cleanText(piece.NomPie),
                material: cleanText(piece.MatPie),
                grade: cleanText(piece.CalPie),
                hardness: cleanText(piece.DurPie),
                od: roundNumber(piece.DiaExt, 3),
                length: roundNumber(piece.Longit, 3),
                id: roundNumber(piece.DiaInt, 3),
                model: cleanText(piece.ModPie),
                weight: singleWeight.toFixed(2),
            };
        });

        const totalWeight = (pieces || [])
            .reduce((sum, item) => {
                const elementCode = cleanText(item.CodPie) || "";
                const weight = elementCode.toLowerCase().startsWith("b")
                    ? fetchWeightOfCarbide(item.DiaExt, item.DiaInt, item.Longit)
                    : fetchWeightOfSteel(item.DiaExt, item.DiaInt, item.Longit);
                return sum + weight;
            }, 0)
            .toFixed(2);

        return res.json({
            uid: order.NumOrd,
            invoiceDetails: cleanText(order.InvoiceDetails),
            weight: totalWeight,
            articles,
            externalSteps: (externalRows || []).map((row) => ({
                stepNo: row.NumFas ?? null,
                piece: cleanText(row.CodPie),
                qtyPiece: row.CanPie ?? null,
                orderDate: row.OrderDate ?? null,
                receivedDate: row.FecAlbExt ?? null,
                codProExt: row.CodProExt ?? null,
                price: roundNumber(row.PrePieExt, 2),
                challan: cleanText(row.NumAlbExt),
            })),
            carbideOrderHistory: (carbideOrderRows || []).map((row) => ({
                uid: row.UID ?? null,
                element: cleanText(row.ELEMENT),
                grade: cleanText(row.GRADE),
                od: row.OD ?? null,
                length: row.LENGTH ?? null,
                id: row.ID ?? null,
                qty: row.QTY ?? null,
            })),
            internalSteps: (internalRows || []).map((row) => ({
                stepNo: row.NumFas ?? null,
                startTime: row.HorIni ?? null,
                endTime: row.HorFin ?? null,
                operatorNum: row.CodPer ?? null,
                operatorName: cleanText(row.OperatorName),
                machineName: cleanText(row.TipMaq),
                qtyPiece: row.CanPie ?? null,
                size: cleanText(row.Piece),
            })),
            tracking: (trackingRows || []).map((row) => ({
                uid: cleanText(row.UID),
                sectionName: cleanText(row.SectionName),
                recordDate: row.RecordDate ?? null,
                deviceName: cleanText(row.DeviceName),
            })),
        });
    } catch (error) {
        console.error("Invoice error:", error);

        return res.status(500).json({
            message: "Unable to fetch invoice data",
            error: error.message,
        });
    }
});

module.exports = router;
