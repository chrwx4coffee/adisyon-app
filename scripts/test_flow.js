const http = require('http');

const request = (method, path, body, token) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3001,
            path: '/api' + path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        if (token) options.headers['Authorization'] = 'Bearer ' + token;

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    resolve(data);
                }
            });
        });

        req.on('error', reject);
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
};

const run = async () => {
    try {
        console.log("Logging in...");
        const waiter = await request('POST', '/login', { username: 'waiter', password: '123456' });
        const kitchen = await request('POST', '/login', { username: 'kitchen', password: '123456' });
        const cashier = await request('POST', '/login', { username: 'cashier', password: '123456' });
        const admin = await request('POST', '/login', { username: 'admin', password: '123456' });

        if (!waiter.token) throw new Error("Waiter login failed: " + JSON.stringify(waiter));
        console.log("Waiter Logged In");

        // Admin adds product first (just in case)
        // Note: Multipart upload is hard with http module without libs, 
        // let's use the 'waiter' to create product but sending JSON if my API supports it?
        // My API uses `upload.single('image')`. Multer handles multipart. 
        // Accessing multipart via raw http in node is verbose.
        // I will assume there is at least one product or use existing DB.
        // Let's try to fetch products first.
        let products = await request('GET', '/products', null, waiter.token);
        let productId;

        if (!products || products.length === 0) {
            console.log("No products found. Creating one via Admin (simulating JSON req if possible, else skipping image)");
            // My addProduct middleware expects multipart. If I send JSON, multer might skip or body parser might handle if I didn't enforce multipart strictly?
            // `upload.single` creates `req.file`. Controller checks `req.file`. Body fields `name, price` come from `req.body`.
            // Multer populates `req.body` only if multipart? 
            // Actually express.json() is also used.
            // If I send JSON, multer might ignore it, but `express.json` will parse body?
            // But `productRoutes` has `upload.single()`. This usually consumes stream.
            // Sending JSON to a multer endpoint often hangs or fails.

            // Hack: Insert product directly into DB via init helper or assume initDb put something? 
            // schema.sql didn't seed products.
            // I should seed a product in `test_flow.js` using direct DB access OR just insert permissions via SQL.
            // Let's just insert one product via SQL for testing purposes using the existing `pool` if we can require it?
            // Yes, I can require '../backend/db/db.js'.
        } else {
            productId = products[0].id;
            console.log("Using existing product ID:", productId);
        }

        if (!productId) {
            // Seed a product directly
            const pool = require('../backend/db/db');
            const res = await pool.query("INSERT INTO products (branch_id, name, price, is_active) VALUES (1, 'Test Product', 25.00, true) RETURNING id");
            productId = res.rows[0].id;
            console.log("Seeded Product ID:", productId);
        }

        console.log("1. Waiter creates order...");
        const order = await request('POST', '/orders', { table_no: "Test-Table-1" }, waiter.token);
        if (!order.id) throw new Error("Order creation failed: " + JSON.stringify(order));
        console.log("Order Created:", order.id);

        console.log("2. Waiter adds item...");
        const addRes = await request('POST', `/orders/${order.id}/items`, { productId: productId, quantity: 2 }, waiter.token);
        console.log("Item Added:", addRes);

        console.log("3. Kitchen checks orders...");
        const openOrders = await request('GET', '/orders?status=OPEN', null, kitchen.token);
        const found = openOrders.find(o => o.id === order.id);
        if (found) console.log("SUCCESS: Kitchen sees order");
        else console.error("FAIL: Kitchen did not see order");

        console.log("4. Cashier closes order...");
        const closeRes = await request('POST', `/orders/${order.id}/close`, {}, cashier.token);
        console.log("Order Closed:", closeRes);

        console.log("5. Checking Z Report...");
        const zReport = await request('GET', '/reports/z-report', null, cashier.token);
        console.log("Z Report:", zReport);

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};

run();
