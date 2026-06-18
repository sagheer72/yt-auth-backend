import dotenv from 'dotenv';
dotenv.config();
import dns from 'dns';

dns.setServers(["1.1.1.1", "8.8.8.8"]);

import app from './app.js';
import connectDB from './config/database.js';


connectDB();

app.listen(3000, () => {
    console.log('Server is running on port 3000');
});