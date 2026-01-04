const PDFDocument = require('pdfkit');
const pool = require('../db/db');

// Helper to format currency
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
};

// Helper to format date
const formatDate = (date) => {
    return new Date(date).toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
};

const generateBranchReport = async (req, res) => {
    try {
        const { branchId } = req.params;
        const { startDate, endDate } = req.query;

        // Determine date range
        let start, end;
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (startDate && endDate) {
            start = new Date(startDate);
            end = new Date(endDate);
            // Ensure end date covers the full day if it's just a date string (set to next day 00:00 or end of day)
            // If user sends 2024-05-20, we likely want up to 2024-05-20 23:59:59.
            // Simplest is to treat end date as inclusive by adding 1 day if it's midnight, or assume client matches.
            // Let's assume input is YYYY-MM-DD.
            end.setHours(23, 59, 59, 999);
        } else {
            // Default to today
            start = new Date(today.setHours(0, 0, 0, 0));
            end = new Date(today.setHours(23, 59, 59, 999));
        }

        // Fetch Branch Details
        const branchRes = await pool.query('SELECT name FROM branches WHERE id = $1', [branchId]);
        if (branchRes.rows.length === 0) {
            return res.status(404).json({ message: 'Şube bulunamadı' });
        }
        const branchName = branchRes.rows[0].name;

        // Fetch Orders Summary (Total Revenue, Order Count)
        const summaryQuery = `
            SELECT 
                COUNT(id) as total_orders,
                COALESCE(SUM(total_amount), 0) as total_revenue
            FROM orders
            WHERE branch_id = $1 
            AND status = 'COMPLETED'
            AND created_at BETWEEN $2 AND $3
        `;
        const summaryRes = await pool.query(summaryQuery, [branchId, start, end]);
        const { total_orders, total_revenue } = summaryRes.rows[0];

        // Fetch Product Breakdown
        const productQuery = `
            SELECT 
                p.name as product_name,
                SUM(oi.quantity) as total_quantity,
                SUM(oi.quantity * oi.price) as total_sales
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            JOIN products p ON oi.product_id = p.id
            WHERE o.branch_id = $1 
            AND o.status = 'COMPLETED'
            AND o.created_at BETWEEN $2 AND $3
            GROUP BY p.name
            ORDER BY total_sales DESC
        `;
        const productRes = await pool.query(productQuery, [branchId, start, end]);
        const products = productRes.rows;

        // Create PDF
        const doc = new PDFDocument({ margin: 50 });

        // Set headers for download
        const filename = `Rapor_${branchName.replace(/\s+/g, '_')}_${formatDate(start).replace(/\./g, '-')}.pdf`;
        // Encode filename for content disposition to handle non-ASCII characters
        const encodedFilename = encodeURIComponent(filename);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodedFilename}`);

        doc.pipe(res);

        // --- PDF Content ---

        // Header
        doc.fontSize(20).text('Adisyon Gün Sonu Raporu', { align: 'center' });
        doc.moveDown();

        doc.fontSize(12).text(`Şube: ${branchName}`);
        doc.text(`Tarih Aralığı: ${formatDate(start)} - ${formatDate(end)}`);
        doc.text(`Rapor Oluşturulma Tarihi: ${new Date().toLocaleString('tr-TR')}`);
        doc.moveDown();

        // Summary Section
        doc.fontSize(16).text('Özet', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(12).text(`Toplam Sipariş: ${total_orders}`);
        doc.text(`Toplam Ciro: ${formatCurrency(total_revenue)}`);
        doc.moveDown();

        // Product Breakdown Section
        doc.fontSize(16).text('Ürün Satış Detayları', { underline: true });
        doc.moveDown(0.5);

        // Table Header
        const tableTop = doc.y;
        const itemX = 50;
        const qtyX = 350;
        const totalX = 450;

        doc.fontSize(10).font('Helvetica-Bold');
        doc.text('Ürün Adı', itemX, tableTop);
        doc.text('Adet', qtyX, tableTop);
        doc.text('Toplam', totalX, tableTop);

        doc.moveTo(itemX, tableTop + 15).lineTo(550, tableTop + 15).stroke();

        let y = tableTop + 25;
        doc.font('Helvetica');

        products.forEach(item => {
            // Check for page break
            if (y > 700) {
                doc.addPage();
                y = 50;
            }

            doc.text(item.product_name, itemX, y);
            doc.text(item.total_quantity.toString(), qtyX, y);
            doc.text(formatCurrency(item.total_sales), totalX, y);
            y += 20;
        });

        if (products.length === 0) {
            doc.text('Bu tarih aralığında satış bulunmamaktadır.', itemX, y);
        }

        // Footer
        doc.end();

    } catch (error) {
        console.error('Report generation error:', error);
        if (!res.headersSent) {
            res.status(500).json({ message: 'Rapor oluşturulurken hata oluştu' });
        }
    }
};

// ... existing code ...

const getReturnedItems = async (req, res) => {
    try {
        const branchId = req.user.branch_id;
        // Allows filtering by date range if needed, defaulting to last 30 days or all time? 
        // Logic says "Returned History", maybe last 24h or all? 
        // Frontend doesn't pass dates yet, so let's fetch last 50 items.

        const query = `
            SELECT 
                oi.id,
                p.name as product_name,
                o.table_no,
                oi.quantity,
                oi.price,
                u.username as returned_by_user,
                oi.returned_at
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            JOIN products p ON oi.product_id = p.id
            LEFT JOIN users u ON oi.returned_by = u.id
            WHERE o.branch_id = $1 AND oi.status = 'RETURNED'
            ORDER BY oi.returned_at DESC
            LIMIT 100
        `;

        const result = await pool.query(query, [branchId]);
        res.json(result.rows);

    } catch (error) {
        console.error('Fetch returned items error:', error);
        res.status(500).json({ message: 'İade geçmişi alınamadı' });
    }
};

const getGlobalStats = async (req, res) => {
    try {
        const stats = {
            total_revenue: 0,
            total_orders: 0,
            total_branches: 0,
            total_users: 0,
            active_tables: 0
        };

        // Total Revenue and Orders (Completed)
        const revenueRes = await pool.query("SELECT SUM(total_amount) as rev, COUNT(id) as cnt FROM orders WHERE status = 'COMPLETED'");
        if (revenueRes.rows[0]) {
            stats.total_revenue = revenueRes.rows[0].rev || 0;
            stats.total_orders = revenueRes.rows[0].cnt || 0;
        }

        // Total Branches
        const branchRes = await pool.query("SELECT COUNT(id) FROM branches");
        stats.total_branches = parseInt(branchRes.rows[0].count);

        // Total Users
        const userRes = await pool.query("SELECT COUNT(id) FROM users");
        stats.total_users = parseInt(userRes.rows[0].count);

        // Active Tables (Open Orders)
        const activeRes = await pool.query("SELECT COUNT(*) FROM orders WHERE status = 'OPEN'");
        stats.active_tables = parseInt(activeRes.rows[0].count);

        res.json(stats);

    } catch (error) {
        console.error('Global stats error:', error);
        res.status(500).json({ message: 'İstatistikler alınamadı' });
    }
};

module.exports = {
    generateBranchReport,
    getReturnedItems,
    getGlobalStats
};
