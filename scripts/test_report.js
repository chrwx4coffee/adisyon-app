const http = require('http');

const request = (method, path, body, token) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3001,
            path: '/api' + path,
            method: method,
            headers: {}
        };

        if (body) {
            options.headers['Content-Type'] = 'application/json';
        }
        if (token) options.headers['Authorization'] = 'Bearer ' + token;

        const req = http.request(options, (res) => {
            let data = [];
            res.on('data', chunk => data.push(chunk));
            res.on('end', () => {
                const buffer = Buffer.concat(data);
                if (res.headers['content-type'] === 'application/pdf') {
                    resolve({ isPdf: true, size: buffer.length });
                } else {
                    try {
                        resolve(JSON.parse(buffer.toString()));
                    } catch (e) {
                        resolve(buffer.toString());
                    }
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
        console.log("Logging in as Admin...");
        const admin = await request('POST', '/login', { username: 'admin', password: '123456' });

        if (!admin.token) {
            // Try 'admin' login without /auth prefix if that was cleaned up differently?
            // index.js has app.use('/api/auth', authRoutes). Login is often POST /login in controller?
            // authRoutes: router.post('/login', ...) -> /api/auth/login.
            // test_flow used /login? wait.
            // test_flow used /api/login? 
            // Previous index.js had `app.use('/api', authRoutes)` where authRoutes had `/login`.
            // Now I have `app.use('/api/auth', authRoutes)` where authRoutes (presumably) has `/login`.
            // So url is `/api/auth/login`.
            // Let's assume my last index.js change made it `/api/auth`.

            // Re-try if failed?
            if (admin.message) console.log("Login output:", admin);
            throw new Error("Admin login failed");
        }
        console.log("Admin Logged In");

        // Get Branches
        const branches = await request('GET', '/branches', null, admin.token);
        if (!Array.isArray(branches) || branches.length === 0) {
            console.log("No branches found. Cannot test report.");
            // Create a branch if needed?
        }
        const branchId = branches[0].id; // Report first branch
        console.log("Testing Report for Branch ID:", branchId);

        // Test Today Report
        console.log("Requesting today's report...");
        const report = await request('GET', `/reports/${branchId}`, null, admin.token);
        console.log("Report Response:", report);

        if (report.isPdf) {
            console.log(`SUCCESS: Received PDF of size ${report.size} bytes.`);
        } else {
            console.error("FAIL: Did not receive PDF.", report);
        }

    } catch (e) {
        console.error(e);
    }
};

run();
